import { Module, OnModuleInit } from '@nestjs/common';
import { OcppService } from './ocpp.service';
// import { KafkaModule } from '../kafka/kafka.module';

@Module({
	// imports: [KafkaModule],
	providers: [OcppService],
	exports: [OcppService],
})
// export class OcppModule implements OnModuleInit {
// 	constructor(private readonly ocppService: OcppService) {}

// 	async onModuleInit() {
// 		await this.ocppService.init();
// 	}
// }
export class OcppModule {}
