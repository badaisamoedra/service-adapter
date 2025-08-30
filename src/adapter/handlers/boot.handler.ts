import { Injectable } from '@nestjs/common';
import { KafkaEventPublisher } from '../../kafka/kafkaPublisher.service';
import { Topics, Envelope, BootNotificationReceived } from '@plugind/contracts';

@Injectable()
export class BootHandler {
	constructor(private readonly publisher: KafkaEventPublisher) {}

	async handle(cpId: string, payload: any): Promise<void> {
		console.log('masuk ===> handle boot');
		const event: Envelope<BootNotificationReceived> = {
			ts: Date.now(),
			data: { cpId, payload },
		};
		await this.publisher.publish(Topics.BootNotificationReceived, event);
	}
}
