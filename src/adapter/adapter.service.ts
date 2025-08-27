import { Injectable, Logger } from '@nestjs/common';
import { OcppServerService, createRPCError } from '@ocpp';
// import { KafkaProducerService } from '../kafka/kafka.producer';

@Injectable()
export class AdapterService {
	private readonly logger = new Logger(AdapterService.name);

	constructor(private readonly ocppServer: OcppServerService) {}

	async init() {
		// Server-level authentication
		this.ocppServer.auth((accept, reject, handshake) => {
			// Example: validate authorization header
			// if (handshake.headers['authorization'] !== 'Bearer secret') return reject();

			// OK
			accept({ sessionId: `session-${Date.now()}` });
		});

		this.ocppServer.on('error', (err, client) => {
			this.logger.error(
				`Schema/Protocol error for ${client?.identity || 'unknown'}: ${err.message}`,
				err.stack,
			);
		});

		// Log handshake failures for troubleshooting invalid headers
		this.ocppServer.on(
			'upgradeAborted',
			({ error, request, identity }: any) => {
				const proto = request?.headers?.['sec-websocket-protocol'];
				this.logger.warn(
					`Upgrade aborted for ${identity ?? 'unknown'}: ${error?.message ?? error}. Sec-WebSocket-Protocol='${proto}'`,
				);
			},
		);

		this.ocppServer.on('client', async (client: any) => {
			this.logger.log(`${client.session.sessionId} connected!`);

			const cpId = client.identity;
			this.logger.log(`New CP connected: ${cpId}`);

			try {
				// BootNotification Handler
				client.handle('BootNotification', async (payload: any) => {
					this.logger.log(
						`BootNotification: ${JSON.stringify(payload)}`,
					);
					return {
						status: 'Accepted',
						currentTime: new Date().toISOString(),
						interval: 300,
					};
				});
			} catch (error: any) {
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
				return {};
			});

			// StartTransaction Handler
			client.handle('StartTransaction', async (payload: any) => {
				this.logger.log(`StartTransaction: ${JSON.stringify(payload)}`);
				return {
					transactionId: Math.floor(Math.random() * 10000),
					idTagInfo: { status: 'Accepted' },
				};
			});

			// StopTransaction Handler
			client.handle('StopTransaction', async (payload: any) => {
				this.logger.log(`StopTransaction: ${JSON.stringify(payload)}`);
				return { idTagInfo: { status: 'Accepted' } };
			});

			// MeterValues Handler
			client.handle('MeterValues', async (payload: any) => {
				this.logger.debug(`MeterValues: ${JSON.stringify(payload)}`);
				return {};
			});

			// Authorize Handler
			client.handle('Authorize', async (payload: any) => {
				this.logger.log(`Authorize: ${JSON.stringify(payload)}`);
				return { idTagInfo: { status: 'Accepted' } };
			});
		});

		await this.ocppServer.listen(9225, '0.0.0.0');
	}
}
