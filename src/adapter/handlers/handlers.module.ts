import { Module } from '@nestjs/common';
import { KafkaModule } from '../../kafka/kafka.module';
import { AuthorizeHandler } from './authorize.handler';
import { BootHandler } from './boot.handler';
import { HeartbeatHandler } from './heartbeat.handler';
import { MeterValuesHandler } from './meter-values.handler';
import { StartTransactionHandler } from './start.handler';
import { StatusHandler } from './status.handler';
import { StopTransactionHandler } from './stop.handler';
import { AuthHandler } from './auth.handler';

@Module({
	imports: [KafkaModule],
	providers: [
		AuthorizeHandler,
		BootHandler,
		HeartbeatHandler,
		MeterValuesHandler,
		StartTransactionHandler,
		StatusHandler,
		StopTransactionHandler,
		AuthHandler,
	],
	exports: [
		AuthorizeHandler,
		BootHandler,
		HeartbeatHandler,
		MeterValuesHandler,
		StartTransactionHandler,
		StatusHandler,
		StopTransactionHandler,
		AuthHandler,
	],
})
export class HandlersModule {}
