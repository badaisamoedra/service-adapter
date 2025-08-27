import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { OCPP_CLIENT_OPTIONS } from './common/tokens';
import type { OcppClientOptions } from './common/types';

// client.js exports module.exports = RPCClient (CJS default export)
// Use require-style import to interop safely without esModuleInterop.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const RPCClient: any = require('../lib/client');

@Injectable()
export class OcppClientService implements OnModuleDestroy {
	private readonly logger = new Logger(OcppClientService.name);
	private client: any | null = null;

	constructor(
		@Inject(OCPP_CLIENT_OPTIONS)
		private readonly options: OcppClientOptions = {},
	) {}

	/** Create a new underlying RPC client */
	create(options: Record<string, any>): any {
		this.client = new RPCClient(options);
		return this.client;
	}

	get instance(): any | null {
		return this.client;
	}

	async close(): Promise<void> {
		try {
			await this.client?.close?.();
		} catch (e) {
			this.logger.warn(
				`Error closing OCPP client: ${(e as Error).message}`,
			);
		} finally {
			this.client = null;
		}
	}

	async onModuleDestroy(): Promise<void> {
		await this.close();
	}
}
