import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OcppLibModule } from '@ocpp';
import { OcppModule } from './adapter/adapter.module';

import { KafkaModule } from './kafka/kafka.module';
import { HandlersModule } from './adapter/handlers/handlers.module';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: [
				`.env.stage.${process.env.STAGE ?? ''}`.replace(/\.$/, ''),
				'.env',
			],
		}),
		OcppLibModule.forRootAsync({
			imports: [ConfigModule],
			inject: [ConfigService],
			useFactory: async (config: ConfigService) => {
				// Parse OCPP_PROTOCOLS
				const protocolsParsed = config
					.get<string>('OCPP_PROTOCOLS')
					?.split(',')
					.map((s) => s.trim())
					.filter(Boolean);
				const protocols =
					protocolsParsed && protocolsParsed.length > 0
						? protocolsParsed
						: ['ocpp1.6'];

				// Parse OCPP_STRICT_MODE (boolean or CSV list)
				const strictRaw = (config.get<string>('OCPP_STRICT_MODE') || '')
					.trim()
					.toLowerCase();

				// strictMode can be boolean or array<string>
				let strictMode: boolean | string[] = false;
				if (strictRaw === 'true') {
					strictMode = true; // apply strict validation to all protocols list
				} else if (strictRaw === 'false' || strictRaw === '') {
					strictMode = false;
				} else {
					const strictList = strictRaw
						.split(',')
						.map((s) => s.trim())
						.filter(Boolean);
					// If someone configured a strict list, ensure they exist in 'protocols'
					const unknown = strictList.filter(
						(p) => !protocols.includes(p),
					);
					if (unknown.length > 0) {
						throw new Error(
							`OCPP_STRICT_MODE lists protocols not present in OCPP_PROTOCOLS: ${unknown.join(', ')}`,
						);
					}
					strictMode = strictList;
				}

				return {
					server: {
						protocols,
						strictMode,
					},
				};
			},
		}),
		KafkaModule,
		HandlersModule,
		OcppModule,
	],
	controllers: [],
	providers: [],
})
export class AppModule {}
