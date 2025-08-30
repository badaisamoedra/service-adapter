import { Module, OnModuleInit } from '@nestjs/common';
import { AdapterService } from './adapter.service';
import { HandlersModule } from './handlers/handlers.module';
import { AdapterConsumer } from './outbound/adapter.consumer';

@Module({
	imports: [HandlersModule],
	providers: [AdapterService, AdapterConsumer],
	exports: [AdapterService],
})
export class OcppModule implements OnModuleInit {
	constructor(private readonly adapterService: AdapterService) {}

	async onModuleInit() {
		await this.adapterService.init();
	}
}
