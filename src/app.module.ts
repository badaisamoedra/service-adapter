import { Module } from '@nestjs/common';
import { OcppModule } from './ocpp/ocpp.module';

@Module({
	imports: [OcppModule],
	controllers: [],
	providers: [],
})
export class AppModule {}
