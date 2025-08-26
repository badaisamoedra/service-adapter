import { Injectable, Logger } from '@nestjs/common';
import { RPCServer, createRPCError } from 'ocpp-rpc';
// import { KafkaProducerService } from '../kafka/kafka.producer';

@Injectable()
export class OcppService {
	private server: RPCServer;
	private readonly logger = new Logger(OcppService.name);

	// constructor(private readonly kafkaProducer: KafkaProducerService) {}

	async init() {
		console.log('BEFORE MASUK');
		this.server = new RPCServer({
			protocols: ['ocpp1.6'],
			strictMode: true,
		});

		console.log('BEFORE MASUK 02');

		// Authentication step
		this.server.auth((accept, reject, handshake) => {
			// bisa validasi Authorization header di handshake.headers
			// contoh reject unauthorized CP:
			// if (handshake.headers['authorization'] !== 'Bearer secret') return reject();

			// kalau OK:
			accept({
				sessionId: `session-${Date.now()}`, // custom property untuk tracking
			});
		});

		console.log('BEFORE MASUK 03');

		this.server.on('error', (err, client) => {
			console.log('BEFORE MASUK TAI 01');
			this.logger.error(
				`Schema/Protocol error for ${client?.identity || 'unknown'}: ${err.message}`,
				err.stack,
			);
		});

		console.log('BEFORE MASUK 04');

		this.server.on('client', async (client: any) => {
			this.logger.log(`${client.session.sessionId} connected!`);

			const cpId = client.identity;
			this.logger.log(`New CP connected: ${cpId}`);

			console.log('BEFORE MASUK TAI 02');

			try {
				// BootNotification Handler
				client.handle('BootNotification', async (payload: any) => {
					console.log('BEFORE MASUK TAI 03');
					this.logger.log(
						`StartTransaction: ${JSON.stringify(payload)}`,
					);
					// // Call Message Broker
					// await this.kafkaProducer.publish(
					// 	'ocpp.boot_notification.received',
					// 	payload,
					// );

					return {
						status: 'Accepted',
						currentTime: new Date().toISOString(),
						interval: 300,
					};
				});
			} catch (error) {
				console.log('ERROR ==>', error);
				throw createRPCError(error.type, error.message);
			}

			// Heartbeat Handler
			client.handle('Heartbeat', async () => {
				this.logger.debug(`Heartbeat received`);
				return { currentTime: new Date().toISOString() };
			});

			// StatusNotification Handler
			client.handle('StatusNotification', async (payload: any) => {
				this.logger.log(
					`StatusNotification: ${JSON.stringify(payload)}`,
				);

				// // Call Message Broker
				// await this.kafkaProducer.publish(
				// 	'ocpp.status_notification.received',
				// 	payload,
				// );

				return {};
			});

			// StartTransaction Handler
			client.handle('StartTransaction', async (payload: any) => {
				this.logger.log(`StartTransaction: ${JSON.stringify(payload)}`);

				// // Call Message Broker
				// await this.kafkaProducer.publish(
				// 	'ocpp.start_transaction.received',
				// 	payload,
				// );

				return {
					transactionId: Math.floor(Math.random() * 10000), // simulate transactionId
					idTagInfo: { status: 'Accepted' },
				};
			});

			// StopTransaction Handler
			client.handle('StopTransaction', async (payload: any) => {
				this.logger.log(`StopTransaction: ${JSON.stringify(payload)}`);

				// // Call Message Broker
				// await this.kafkaProducer.publish(
				// 	'ocpp.stop_transaction.received',
				// 	payload,
				// );

				return { idTagInfo: { status: 'Accepted' } };
			});

			// MeterValues Handler
			client.handle('MeterValues', async (payload: any) => {
				this.logger.debug(`MeterValues: ${JSON.stringify(payload)}`);

				// // Call Message Broker
				// await this.kafkaProducer.publish(
				// 	'ocpp.meter_values.received',
				// 	payload,
				// );
				return {};
			});

			// Authorize Handler
			client.handle('Authorize', async (payload: any) => {
				this.logger.log(`Authorize: ${JSON.stringify(payload)}`);

				// // Call Message Broker
				// await this.kafkaProducer.publish(
				// 	'ocpp.authorize.received',
				// 	payload,
				// );

				return { idTagInfo: { status: 'Accepted' } };
			});
		});

		this.server.listen(9220, '0.0.0.0', () => {
			this.logger.log('OCPP Adapter listening on ws://0.0.0.0:9220');
		});
	}
}
