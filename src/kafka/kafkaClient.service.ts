import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type Msg = { key?: Buffer; value?: Buffer; headers?: Record<string, any> };

@Injectable()
export class KafkaClientService {
	private readonly logger = new Logger(KafkaClientService.name);
	private kafka: any | null = null;
	private producer: any | null = null;
	private consumer: any | null = null;
	private ready = false;

	private running = false;
	private subscribedTopics = new Set<string>();
	private handlers = new Map<string, Array<(msg: Msg) => Promise<void>>>();

	constructor(private readonly config: ConfigService) {}

	async ensure(): Promise<void> {
		if (this.ready) return;
		const brokers = this.config.get<string>('KAFKA_BROKERS');
		const clientId =
			this.config.get<string>('KAFKA_CLIENT_ID') || 'service-adapter';
		if (!brokers) {
			this.logger.warn(
				'KAFKA_BROKERS not set; Kafka integration disabled',
			);
			return;
		}
		let mod: any;
		try {
			mod = await import('kafkajs');
		} catch {
			mod = null;
		}
		const KafkaCtor = mod?.Kafka ?? mod?.default?.Kafka;
		if (!KafkaCtor) {
			this.logger.warn(
				'kafkajs not installed; Kafka integration disabled',
			);
			return;
		}
		this.kafka = new KafkaCtor({
			clientId,
			brokers: brokers
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean),
		});
		this.producer = this.kafka.producer();
		await this.producer.connect();
		const groupId =
			this.config.get<string>('KAFKA_GROUP_ID') || `${clientId}-group`;
		this.consumer = this.kafka.consumer({ groupId });
		await this.consumer.connect();
		this.ready = true;
		this.logger.log('Kafka connected');
	}

	isEnabled() {
		return this.ready;
	}

	async publish(
		topic: string,
		message: any,
		headers?: Record<string, string>,
	): Promise<void> {
		await this.ensure();
		if (!this.producer) return; // disabled
		await this.producer.send({
			topic,
			messages: [{ value: JSON.stringify(message), headers }],
		});
	}

	private async startRunIfNeeded() {
		if (!this.consumer || this.running) return;
		this.running = true;
		// Do not await run; it never resolves until stopped
		this.consumer
			.run({
				eachMessage: async ({ topic, message }: any) => {
					const list = this.handlers.get(topic) || [];
					for (const h of list) {
						try {
							await h({
								key: message.key,
								value: message.value,
								headers: message.headers,
							});
						} catch (e) {
							this.logger.error(
								`Kafka handler error for ${topic}: ${e?.message ?? e}`,
							);
						}
					}
				},
			})
			.catch((e: any) => {
				this.running = false;
				this.logger.error(
					`Kafka consumer.run error: ${e?.message ?? e}`,
				);
			});
	}

	async subscribe(
		topic: string,
		handler: (msg: Msg) => Promise<void>,
	): Promise<void> {
		await this.ensure();
		if (!this.consumer) return; // disabled

		// register handler
		const arr = this.handlers.get(topic) || [];
		arr.push(handler);
		this.handlers.set(topic, arr);

		if (this.subscribedTopics.has(topic)) {
			// already subscribed; just ensure running
			await this.startRunIfNeeded();
			return;
		}

		// Try to subscribe; if running and broker rejects, stop+resubscribe+restart
		try {
			await this.consumer.subscribe({ topic, fromBeginning: false });
			this.subscribedTopics.add(topic);
		} catch (e: any) {
			this.logger.warn(
				`Subscribe failed for ${topic} (${e?.message ?? e}); attempting restart`,
			);
			try {
				await this.consumer.stop();
				this.running = false;
				await this.consumer.subscribe({ topic, fromBeginning: false });
				this.subscribedTopics.add(topic);
			} catch (e2: any) {
				this.logger.error(
					`Failed to subscribe to ${topic} after restart: ${e2?.message ?? e2}`,
				);
				return;
			}
		}

		await this.startRunIfNeeded();
	}
}
