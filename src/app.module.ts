import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OcppLibModule } from '@ocpp';
import { OcppModule } from './adapter/adapter.module';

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
				const parsed = config
					.get<string>('OCPP_PROTOCOLS')
					?.split(',')
					.map((s) => s.trim())
					.filter(Boolean);
				const protocols =
					parsed && parsed.length > 0 ? parsed : ['ocpp1.6'];
				const strictMode =
					config.get<string>('OCPP_STRICT_MODE') === 'true';
				return {
					server: {
						protocols,
						strictMode,
					},
				};
			},
		}),
		OcppModule,
	],
	controllers: [],
	providers: [],
})
export class AppModule {}
