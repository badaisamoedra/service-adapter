import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { EventEmitter } from 'events';
import type { Server as HttpServer } from 'http';
import type { AddressInfo } from 'net';
import { OCPP_SERVER_OPTIONS } from './tokens';
import type { AuthCallback, OcppServerOptions } from './types';

// RPCServer is CommonJS default export from ./lib/server.js
// eslint-disable-next-line @typescript-eslint/no-var-requires
const RPCServer: any = require('./lib/server');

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
		}
		return this.server;
	}

	on(
		event: 'client' | 'error' | 'closing' | 'close' | 'upgradeAborted',
		listener: (...args: any[]) => void,
	): void {
		this.ensureServer().on(event as any, listener);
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
