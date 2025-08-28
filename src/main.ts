import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
	// only for websocket
	await NestFactory.createApplicationContext(AppModule, {
		logger: ['log', 'error', 'warn', 'debug'],
	});
}
bootstrap();
