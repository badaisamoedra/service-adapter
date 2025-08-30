import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { KafkaClientService } from '../../kafka/kafkaClient.service';
import {
	Topics,
	Envelope,
	RemoteStartRequest,
	RemoteStartResult,
} from '@plugind/contracts';

@Injectable()
export class AdapterConsumer implements OnModuleInit {
	private readonly logger = new Logger(AdapterConsumer.name);
	constructor(private readonly kafka: KafkaClientService) {}

	async onModuleInit() {
		// consume outbound commands to CP
		await this.kafka.subscribe(
			Topics.RemoteStartRequest,
			async (message) => {
				const value = message.value
					? (JSON.parse(
							message.value.toString('utf8'),
						) as Envelope<RemoteStartRequest>)
					: null;
				if (!value) return;
				// TODO: locate websocket client by cpId and send OCPP RemoteStartTransaction
				this.logger.log(
					`RemoteStartRequest received for ${value.data.cpId}`,
				);
				// For demo, immediately publish a result
				const result: Envelope<RemoteStartResult> = {
					correlationId: value.correlationId,
					ts: Date.now(),
					data: { cpId: value.data.cpId, accepted: true },
				};
				await this.kafka.publish(Topics.RemoteStartResult, result);
			},
		);
	}
}
