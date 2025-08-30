import { Injectable, Logger } from '@nestjs/common';
import { OcppServerService } from '@ocpp';
import {
	validateCpId,
	validateBasicAuth,
	CP_TENANT,
	validateBootInfo,
	validateClientCert,
	validateTenant,
	isIpAllowed,
} from './security/policy';
import {
	BootNotificationDto16,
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
import { AuthorizeHandler } from './handlers/authorize.handler';
import { BootHandler } from './handlers/boot.handler';
import { HeartbeatHandler } from './handlers/heartbeat.handler';
import { StatusHandler } from './handlers/status.handler';
import { MeterValuesHandler } from './handlers/meter-values.handler';
import { StartTransactionHandler } from './handlers/start.handler';
import { StopTransactionHandler } from './handlers/stop.handler';
import { AuthHandler } from './handlers/auth.handler';

@Injectable()
export class AdapterService {
	private readonly logger = new Logger(AdapterService.name);

	constructor(
		private readonly ocppServer: OcppServerService,
		private readonly authorizeHandler: AuthorizeHandler,
		private readonly bootHandler: BootHandler,
		private readonly heartbeatHandler: HeartbeatHandler,
		private readonly statusHandler: StatusHandler,
		private readonly meterValuesHandler: MeterValuesHandler,
		private readonly startHandler: StartTransactionHandler,
		private readonly stopHandler: StopTransactionHandler,
		private readonly authHandler: AuthHandler,
	) {}

	async init() {
		// Server-level authentication via Kafka RPC
		this.ocppServer.auth(async (accept, reject, handshake) => {
			try {
				const cpId = String(handshake.identity || '');
				const tenant =
					(handshake.headers['x-tenant-id'] as string | undefined) ??
					undefined;
				const remoteIp =
					(handshake.remoteAddress as string | undefined) ??
					undefined;

				// // Quick local guard for obviously wrong identities
				// if (!validateCpId(cpId)) return reject(403, 'Unknown CP_ID');

				// const basicPassword = (handshake as any).password as
				// 	| string
				// 	| undefined;
				// // Ask service-auth through Kafka
				// const resp = await this.authHandler.validateHandshake({
				// 	cpId,
				// 	tenant: tenant ?? null,
				// 	basicPassword: basicPassword ?? null,
				// 	remoteIp: remoteIp ?? null,
				// });
				// if (resp && !resp.ok) {
				// 	return reject(401, resp.reason || 'Unauthorized');
				// }

				// // Fallback to local basic check if Kafka is disabled or no response
				// if (!resp) {
				// 	if (!validateBasicAuth(cpId, basicPassword))
				// 		return reject(401, 'Invalid credentials');
				// }

				// // 3) TLS client certificate (if WSS + mTLS) — validate when available
				// if (!validateClientCert(handshake.request))
				// 	return reject(401, 'Invalid client certificate');

				// // 4) Tenant whitelist
				// if (!validateTenant(cpId, tenant ?? null))
				// 	return reject(403, 'Tenant not allowed');

				// // 5) IP-based filtering
				// if (!isIpAllowed(remoteIp))
				// 	return reject(403, 'IP not allowed');

				accept({
					sessionId: `session-${Date.now()}`,
					// tenant: resp?.tenant ?? tenant ?? CP_TENANT[cpId],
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

			client.handle(
				'BootNotification',
				async (payload: BootNotificationDto16) => {
					this.logger.log(
						`BootNotification: ${JSON.stringify(payload)}`,
					);
					await this.bootHandler.handle(cpId, payload);
					// Always accept; downstream services validate via Kafka and may instruct disconnect.
					return {
						status: 'Accepted',
						currentTime: new Date().toISOString(),
						interval: 300,
					};
				},
			);

			client.handle('Heartbeat', async () => {
				await this.heartbeatHandler.handle(cpId);
				return { currentTime: new Date().toISOString() };
			});

			// client.handle(
			// 	'StatusNotification',
			// 	async (payload: StatusNotificationDto16) => {
			// 		this.logger.log(
			// 			`StatusNotification: ${JSON.stringify(payload)}`,
			// 		);
			// 		await this.statusHandler.handle(cpId, payload);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'StartTransaction',
			// 	async (payload: StartTransactionDto16) => {
			// 		this.logger.log(
			// 			`StartTransaction: ${JSON.stringify(payload)}`,
			// 		);
			// 		return await this.startHandler.handle(cpId, payload);
			// 	},
			// );

			// client.handle(
			// 	'StopTransaction',
			// 	async (payload: StopTransactionDto16) => {
			// 		this.logger.log(
			// 			`StopTransaction: ${JSON.stringify(payload)}`,
			// 		);
			// 		return await this.stopHandler.handle(cpId, payload);
			// 	},
			// );

			// client.handle('MeterValues', async (payload: MeterValuesDto16) => {
			// 	await this.meterValuesHandler.handle(cpId, payload);
			// 	return {};
			// });

			// client.handle('Authorize', async (payload: AuthorizeDto16) => {
			// 	this.logger.log(`Authorize: ${JSON.stringify(payload)}`);
			// 	return await this.authorizeHandler.handle(cpId, payload);
			// });

			// client.handle(
			// 	'DataTransfer',
			// 	async (payload: DataTransferDto16) => {
			// 		this.logger.log(`DataTransfer: ${JSON.stringify(payload)}`);
			// 		return { status: 'Accepted' };
			// 	},
			// );

			// client.handle(
			// 	'DiagnosticsStatusNotification',
			// 	async (payload: DiagnosticsStatusNotificationDto16) => {
			// 		this.logger.log(
			// 			`DiagnosticsStatusNotification: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'FirmwareStatusNotification',
			// 	async (payload: FirmwareStatusNotificationDto16) => {
			// 		this.logger.log(
			// 			`FirmwareStatusNotification: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'TransactionEvent',
			// 	async (payload: TransactionEventDto201) => {
			// 		this.logger.log(
			// 			`TransactionEvent: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'DataTransfer',
			// 	async (payload: DataTransferDto201) => {
			// 		this.logger.log(
			// 			`DataTransfer(2.x): ${JSON.stringify(payload)}`,
			// 		);
			// 		return { status: 'Accepted' };
			// 	},
			// );

			// client.handle(
			// 	'PublishFirmwareStatusNotification',
			// 	async (payload: PublishFirmwareStatusNotificationDto201) => {
			// 		this.logger.log(
			// 			`PublishFirmwareStatusNotification: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'LogStatusNotification',
			// 	async (payload: LogStatusNotificationDto201) => {
			// 		this.logger.log(
			// 			`LogStatusNotification: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'SecurityEventNotification',
			// 	async (payload: SecurityEventNotificationDto201) => {
			// 		this.logger.warn(
			// 			`SecurityEventNotification: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'ClearedChargingLimit',
			// 	async (payload: ClearedChargingLimitDto201) => {
			// 		this.logger.log(
			// 			`ClearedChargingLimit: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifyChargingLimit',
			// 	async (payload: NotifyChargingLimitDto201) => {
			// 		this.logger.debug(
			// 			`NotifyChargingLimit: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifyCustomerInformation',
			// 	async (payload: NotifyCustomerInformationDto201) => {
			// 		this.logger.debug(
			// 			`NotifyCustomerInformation: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifyDisplayMessages',
			// 	async (payload: NotifyDisplayMessagesDto201) => {
			// 		this.logger.debug(
			// 			`NotifyDisplayMessages: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifyEVChargingNeeds',
			// 	async (payload: NotifyEVChargingNeedsDto201) => {
			// 		this.logger.debug(
			// 			`NotifyEVChargingNeeds: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifyEVChargingSchedule',
			// 	async (payload: NotifyEVChargingScheduleDto201) => {
			// 		this.logger.debug(
			// 			`NotifyEVChargingSchedule: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle('NotifyEvent', async (payload: NotifyEventDto201) => {
			// 	this.logger.debug(`NotifyEvent: ${JSON.stringify(payload)}`);
			// 	return {};
			// });

			// client.handle(
			// 	'NotifyMonitoringReport',
			// 	async (payload: NotifyMonitoringReportDto201) => {
			// 		this.logger.debug(
			// 			`NotifyMonitoringReport: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifyReport',
			// 	async (payload: NotifyReportDto201) => {
			// 		this.logger.debug(
			// 			`NotifyReport: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle('CostUpdated', async (payload: CostUpdatedDto201) => {
			// 	this.logger.debug(`CostUpdated: ${JSON.stringify(payload)}`);
			// 	return {};
			// });

			// client.handle(
			// 	'NotifyAllowedEnergyTransfer',
			// 	async (payload: NotifyAllowedEnergyTransferDto21) => {
			// 		this.logger.debug(
			// 			`NotifyAllowedEnergyTransfer: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifyDERAlarm',
			// 	async (payload: NotifyDERAlarmDto21) => {
			// 		this.logger.debug(
			// 			`NotifyDERAlarm: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifyDERStartStop',
			// 	async (payload: NotifyDERStartStopDto21) => {
			// 		this.logger.debug(
			// 			`NotifyDERStartStop: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifyPriorityCharging',
			// 	async (payload: NotifyPriorityChargingDto21) => {
			// 		this.logger.debug(
			// 			`NotifyPriorityCharging: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifySettlement',
			// 	async (payload: NotifySettlementDto21) => {
			// 		this.logger.debug(
			// 			`NotifySettlement: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );

			// client.handle(
			// 	'NotifyWebPaymentStarted',
			// 	async (payload: NotifyWebPaymentStartedDto21) => {
			// 		this.logger.debug(
			// 			`NotifyWebPaymentStarted: ${JSON.stringify(payload)}`,
			// 		);
			// 		return {};
			// 	},
			// );
		});

		await this.ocppServer.listen(9225, '0.0.0.0');
	}
}
