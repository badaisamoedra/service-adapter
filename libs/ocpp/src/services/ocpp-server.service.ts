import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { EventEmitter } from 'events';
import type { Server as HttpServer } from 'http';
import type { AddressInfo } from 'net';
import { OCPP_SERVER_OPTIONS } from './common/tokens';
import type { AuthCallback, OcppServerOptions } from './common/types';

// RPCServer is CommonJS default export from ./lib/server.js
// eslint-disable-next-line @typescript-eslint/no-var-requires
// const RPCServer: any = require('./lib/server');
import { RPCServer } from '../lib/server';

export interface ListenOptions {
	port: number;
	host?: string;
}

@Injectable()
export class OcppServerService implements OnModuleDestroy {
	private readonly logger = new Logger(OcppServerService.name);
	private server: any | null = null;

	constructor(
		@Inject(OCPP_SERVER_OPTIONS)
		private readonly options: OcppServerOptions = {},
	) {}

	/** Lazily create the underlying RPCServer */
	private ensureServer(): any {
		if (!this.server) {
			this.server = new RPCServer(this.options as any);
			// attach default client logging
			this.server.on('client', (client: any) =>
				this.attachClientLogging(client),
			);
		}
		return this.server;
	}

	on(
		event: 'client' | 'error' | 'closing' | 'close' | 'upgradeAborted',
		listener: (...args: any[]) => void,
	): void {
		this.ensureServer().on(event as any, listener);
	}

	/** Attach default logging for new clients to observe all inbound/outbound events */
	private attachClientLogging(client: any) {
		const id = client.identity ?? '-';
		const safe = (obj: any) => {
			try {
				return JSON.stringify(obj);
			} catch {
				return String(obj);
			}
		};
		client.on('call', ({ outbound, payload }: any) => {
			try {
				if (!outbound && Array.isArray(payload)) {
					const [, msgId, method, params] = payload;
					this.logger.log(
						`INBOUND ${id} ${method} ${safe(params)} (msg:${msgId})`,
					);
				}
			} catch {}
		});
		client.on(
			'callResult',
			({ outbound, messageId, method, params, result }: any) => {
				const dir = outbound ? 'OUTBOUND' : 'INBOUND';
				this.logger.debug(
					`${dir} RESULT ${id} ${method} ${safe(result)} (msg:${messageId})`,
				);
			},
		);
		client.on(
			'callError',
			({ outbound, messageId, method, params, error }: any) => {
				const dir = outbound ? 'OUTBOUND' : 'INBOUND';
				this.logger.warn(
					`${dir} ERROR ${id} ${method} ${safe(error?.message ?? error)} (msg:${messageId})`,
				);
			},
		);
		client.on('badMessage', ({ buffer, error, response }: any) => {
			this.logger.warn(
				`BAD MESSAGE ${id}: ${safe(error?.message ?? error)} resp=${safe(response)}`,
			);
		});
		client.on('socketError', (err: any) => {
			this.logger.error(
				`SOCKET ERROR ${id}: ${safe(err?.message ?? err)}`,
			);
		});
		client.on('disconnect', ({ code, reason }: any) => {
			this.logger.log(`DISCONNECT ${id}: code=${code} reason=${reason}`);
		});
	}

	auth(cb: AuthCallback): void {
		this.ensureServer().auth(cb as any);
	}

	async listen(port: number, host = '0.0.0.0'): Promise<HttpServer> {
		const http = await this.ensureServer().listen(port, host);
		const addr = http.address() as AddressInfo | null;
		if (addr) {
			this.logger.log(
				`PLUGIND OCPP server listening on ws://${addr.address}:${addr.port}`,
			);
		} else {
			this.logger.log(`OCPP server listening`);
		}
		return http;
	}

	get instance(): any | null {
		return this.server;
	}

	async close(code?: number, reason?: string): Promise<void> {
		if (!this.server) return;
		await this.server.close({ code, reason });
		this.server = null;
	}

	async onModuleDestroy(): Promise<void> {
		await this.close();
	}
}
