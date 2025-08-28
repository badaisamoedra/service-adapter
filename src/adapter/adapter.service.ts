import { Injectable, Logger } from '@nestjs/common';
import { OcppServerService, createRPCError } from '@ocpp';
import {
	validateCpId,
	validateBasicAuth,
	validateClientCert,
	validateTenant,
	isIpAllowed,
	CP_TENANT,
	validateBootInfo,
} from './security/policy';
import {
	BootNotificationDto16,
	HeartbeatDto16,
	StatusNotificationDto16,
	StartTransactionDto16,
	StopTransactionDto16,
	MeterValuesDto16,
	AuthorizeDto16,
	DataTransferDto16,
	DiagnosticsStatusNotificationDto16,
	FirmwareStatusNotificationDto16,
} from './dto/ocpp16.dto';
import {
	TransactionEventDto201,
	DataTransferDto201,
	PublishFirmwareStatusNotificationDto201,
	LogStatusNotificationDto201,
	SecurityEventNotificationDto201,
	ClearedChargingLimitDto201,
	NotifyChargingLimitDto201,
	NotifyCustomerInformationDto201,
	NotifyDisplayMessagesDto201,
	NotifyEVChargingNeedsDto201,
	NotifyEVChargingScheduleDto201,
	NotifyEventDto201,
	NotifyMonitoringReportDto201,
	NotifyReportDto201,
	CostUpdatedDto201,
} from './dto/ocpp201.dto';
import {
	NotifyAllowedEnergyTransferDto21,
	NotifyDERAlarmDto21,
	NotifyDERStartStopDto21,
	NotifyPriorityChargingDto21,
	NotifySettlementDto21,
	NotifyWebPaymentStartedDto21,
} from './dto/ocpp21.dto';
// import { KafkaProducerService } from '../kafka/kafka.producer';

@Injectable()
export class AdapterService {
	private readonly logger = new Logger(AdapterService.name);

	constructor(private readonly ocppServer: OcppServerService) {}

	async init() {
		// Server-level authentication
		this.ocppServer.auth((accept, reject, handshake) => {
			try {
				const cpId = String(handshake.identity || '');
				const tenant = handshake.headers['x-tenant-id'] as
					| string
					| undefined;
				const remoteIp = handshake.remoteAddress as string | undefined;
				// 1) CP_ID validation
				if (!validateCpId(cpId)) return reject(403, 'Unknown CP_ID');

				// 2) Authorization header (Basic) — parsed by library into handshake.password (when username == identity)
				if (!validateBasicAuth(cpId, (handshake as any).password))
					return reject(401, 'Invalid credentials');

				// // 3) TLS client certificate (if WSS + mTLS) — validate when available
				// if (!validateClientCert(handshake.request))
				// 	return reject(401, 'Invalid client certificate');

				// // 4) Tenant whitelist
				// if (!validateTenant(cpId, tenant ?? null))
				// 	return reject(403, 'Tenant not allowed');

				// // 5) IP-based filtering
				// if (!isIpAllowed(remoteIp))
				// 	return reject(403, 'IP not allowed');

				// OK — pass session metadata forward
				accept({
					sessionId: `session-${Date.now()}`,
					tenant: tenant ?? CP_TENANT[cpId],
				});
			} catch (e: any) {
				this.logger.error(`Auth error: ${e?.message ?? e}`);
				return reject(500, 'Auth processing failed');
			}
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

			// OCPP 1.6 — BootNotification Handler
			client.handle(
				'BootNotification',
				async (payload: BootNotificationDto16) => {
					this.logger.log(
						`BootNotification: ${JSON.stringify(payload)}`,
					);
					if (!validateBootInfo(cpId, payload)) {
						this.logger.warn(
							`Boot rejected due to model/vendor policy for ${cpId}`,
						);
						setTimeout(
							() =>
								client.close({
									code: 1000,
									reason: 'Policy rejected',
								}),
							0,
						);
						return {
							status: 'Rejected',
							currentTime: new Date().toISOString(),
							interval: 300,
						};
					}
					return {
						status: 'Accepted',
						currentTime: new Date().toISOString(),
						interval: 300,
					};
				},
			);

			// OCPP 1.6 — Heartbeat Handler
			client.handle('Heartbeat', async () => {
				this.logger.debug(`Heartbeat received`);
				return { currentTime: new Date().toISOString() };
			});

			// OCPP 1.6 — StatusNotification Handler
			client.handle(
				'StatusNotification',
				async (payload: StatusNotificationDto16) => {
					this.logger.log(
						`StatusNotification: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 1.6 — StartTransaction Handler
			client.handle(
				'StartTransaction',
				async (payload: StartTransactionDto16) => {
					this.logger.log(
						`StartTransaction: ${JSON.stringify(payload)}`,
					);
					return {
						transactionId: Math.floor(Math.random() * 10000),
						idTagInfo: { status: 'Accepted' },
					};
				},
			);

			// OCPP 1.6 — StopTransaction Handler
			client.handle(
				'StopTransaction',
				async (payload: StopTransactionDto16) => {
					this.logger.log(
						`StopTransaction: ${JSON.stringify(payload)}`,
					);
					return { idTagInfo: { status: 'Accepted' } };
				},
			);

			// OCPP 1.6 — MeterValues Handler
			client.handle('MeterValues', async (payload: MeterValuesDto16) => {
				this.logger.debug(`MeterValues: ${JSON.stringify(payload)}`);
				return {};
			});

			// OCPP 1.6 — Authorize Handler
			client.handle('Authorize', async (payload: AuthorizeDto16) => {
				this.logger.log(`Authorize: ${JSON.stringify(payload)}`);
				return { idTagInfo: { status: 'Accepted' } };
			});

			// OCPP 1.6 — DataTransfer
			client.handle(
				'DataTransfer',
				async (payload: DataTransferDto16) => {
					this.logger.log(`DataTransfer: ${JSON.stringify(payload)}`);
					return { status: 'Accepted' };
				},
			);

			// OCPP 1.6 — DiagnosticsStatusNotification
			client.handle(
				'DiagnosticsStatusNotification',
				async (payload: DiagnosticsStatusNotificationDto16) => {
					this.logger.log(
						`DiagnosticsStatusNotification: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 1.6 — FirmwareStatusNotification
			client.handle(
				'FirmwareStatusNotification',
				async (payload: FirmwareStatusNotificationDto16) => {
					this.logger.log(
						`FirmwareStatusNotification: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — TransactionEvent
			client.handle(
				'TransactionEvent',
				async (payload: TransactionEventDto201) => {
					this.logger.log(
						`TransactionEvent: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — DataTransfer
			client.handle(
				'DataTransfer',
				async (payload: DataTransferDto201) => {
					this.logger.log(
						`DataTransfer(2.x): ${JSON.stringify(payload)}`,
					);
					return { status: 'Accepted' };
				},
			);

			// OCPP 2.0.1 — PublishFirmwareStatusNotification
			client.handle(
				'PublishFirmwareStatusNotification',
				async (payload: PublishFirmwareStatusNotificationDto201) => {
					this.logger.log(
						`PublishFirmwareStatusNotification: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — LogStatusNotification
			client.handle(
				'LogStatusNotification',
				async (payload: LogStatusNotificationDto201) => {
					this.logger.log(
						`LogStatusNotification: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — SecurityEventNotification
			client.handle(
				'SecurityEventNotification',
				async (payload: SecurityEventNotificationDto201) => {
					this.logger.warn(
						`SecurityEventNotification: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — ClearedChargingLimit
			client.handle(
				'ClearedChargingLimit',
				async (payload: ClearedChargingLimitDto201) => {
					this.logger.log(
						`ClearedChargingLimit: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — NotifyChargingLimit
			client.handle(
				'NotifyChargingLimit',
				async (payload: NotifyChargingLimitDto201) => {
					this.logger.debug(
						`NotifyChargingLimit: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — NotifyCustomerInformation
			client.handle(
				'NotifyCustomerInformation',
				async (payload: NotifyCustomerInformationDto201) => {
					this.logger.debug(
						`NotifyCustomerInformation: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — NotifyDisplayMessages
			client.handle(
				'NotifyDisplayMessages',
				async (payload: NotifyDisplayMessagesDto201) => {
					this.logger.debug(
						`NotifyDisplayMessages: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — NotifyEVChargingNeeds
			client.handle(
				'NotifyEVChargingNeeds',
				async (payload: NotifyEVChargingNeedsDto201) => {
					this.logger.debug(
						`NotifyEVChargingNeeds: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — NotifyEVChargingSchedule
			client.handle(
				'NotifyEVChargingSchedule',
				async (payload: NotifyEVChargingScheduleDto201) => {
					this.logger.debug(
						`NotifyEVChargingSchedule: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — NotifyEvent
			client.handle('NotifyEvent', async (payload: NotifyEventDto201) => {
				this.logger.debug(`NotifyEvent: ${JSON.stringify(payload)}`);
				return {};
			});

			// OCPP 2.0.1 — NotifyMonitoringReport
			client.handle(
				'NotifyMonitoringReport',
				async (payload: NotifyMonitoringReportDto201) => {
					this.logger.debug(
						`NotifyMonitoringReport: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — NotifyReport
			client.handle(
				'NotifyReport',
				async (payload: NotifyReportDto201) => {
					this.logger.debug(
						`NotifyReport: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.0.1 — CostUpdated
			client.handle('CostUpdated', async (payload: CostUpdatedDto201) => {
				this.logger.debug(`CostUpdated: ${JSON.stringify(payload)}`);
				return {};
			});

			// OCPP 2.1 additions — NotifyAllowedEnergyTransfer
			client.handle(
				'NotifyAllowedEnergyTransfer',
				async (payload: NotifyAllowedEnergyTransferDto21) => {
					this.logger.debug(
						`NotifyAllowedEnergyTransfer: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.1 additions — NotifyDERAlarm
			client.handle(
				'NotifyDERAlarm',
				async (payload: NotifyDERAlarmDto21) => {
					this.logger.debug(
						`NotifyDERAlarm: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.1 additions — NotifyDERStartStop
			client.handle(
				'NotifyDERStartStop',
				async (payload: NotifyDERStartStopDto21) => {
					this.logger.debug(
						`NotifyDERStartStop: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.1 additions — NotifyPriorityCharging
			client.handle(
				'NotifyPriorityCharging',
				async (payload: NotifyPriorityChargingDto21) => {
					this.logger.debug(
						`NotifyPriorityCharging: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.1 additions — NotifySettlement
			client.handle(
				'NotifySettlement',
				async (payload: NotifySettlementDto21) => {
					this.logger.debug(
						`NotifySettlement: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);

			// OCPP 2.1 additions — NotifyWebPaymentStarted
			client.handle(
				'NotifyWebPaymentStarted',
				async (payload: NotifyWebPaymentStartedDto21) => {
					this.logger.debug(
						`NotifyWebPaymentStarted: ${JSON.stringify(payload)}`,
					);
					return {};
				},
			);
		});

		await this.ocppServer.listen(9225, '0.0.0.0');
	}
}
