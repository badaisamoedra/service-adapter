import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { OcppService } from './ocpp/ocpp.service';

async function bootstrap() {
	// const app = await NestFactory.create(AppModule);
	// await app.listen(3000);

	const app = await NestFactory.createApplicationContext(AppModule, {
		logger: ['log', 'error', 'warn', 'debug'], // opsional
	});

	// Ambil OcppService dari Nest DI
	const ocppService = app.get(OcppService);

	// Jalankan OCPP server
	await ocppService.init();
}
bootstrap();
