import { Module, OnModuleInit } from '@nestjs/common';
import { AdapterService } from './adapter.service';

@Module({
	providers: [AdapterService],
	exports: [AdapterService],
})
export class OcppModule implements OnModuleInit {
	constructor(private readonly adapterService: AdapterService) {}

	async onModuleInit() {
		await this.adapterService.init();
	}
}
