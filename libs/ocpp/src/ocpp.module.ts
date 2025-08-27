import { DynamicModule, Module, Provider, Global } from '@nestjs/common';
import {
	OCPP_CLIENT_OPTIONS,
	OCPP_SERVER_OPTIONS,
} from './services/common/tokens';
import { OcppServerService } from './services/ocpp-server.service';
import { OcppClientService } from './services/ocpp-client.service';
import type { OcppServerOptions } from './services/common/types';

export interface OcppModuleAsyncOptions {
	imports?: any[];
	inject?: any[];
	useFactory: (
		...args: any[]
	) =>
		| Promise<{ server?: OcppServerOptions }>
		| { server?: OcppServerOptions };
}

@Global()
@Module({
	providers: [OcppServerService, OcppClientService],
	exports: [OcppServerService, OcppClientService],
})
export class OcppLibModule {
	static forRoot(
		options: { server?: OcppServerOptions } = {},
	): DynamicModule {
		const providers: Provider[] = [
			{ provide: OCPP_SERVER_OPTIONS, useValue: options.server ?? {} },
			{ provide: OCPP_CLIENT_OPTIONS, useValue: {} },
		];

		return {
			module: OcppLibModule,
			providers: [...providers],
			exports: [...providers, OcppServerService, OcppClientService],
		};
	}

	static forRootAsync(options: OcppModuleAsyncOptions): DynamicModule {
		const asyncProviders: Provider[] = [
			{
				provide: OCPP_SERVER_OPTIONS,
				useFactory: async (...args: any[]) => {
					const res = await options.useFactory(...args);
					return res.server ?? {};
				},
				inject: options.inject ?? [],
			},
			{ provide: OCPP_CLIENT_OPTIONS, useValue: {} },
		];

		return {
			module: OcppLibModule,
			imports: options.imports ?? [],
			providers: [...asyncProviders],
			exports: [...asyncProviders, OcppServerService, OcppClientService],
		};
	}
}
