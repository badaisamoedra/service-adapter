import { Injectable } from '@nestjs/common';
import { KafkaEventPublisher } from '../../kafka/kafkaPublisher.service';
import { Topics, Envelope, StatusNotification } from '@plugind/contracts';

@Injectable()
export class StatusHandler {
	constructor(private readonly publisher: KafkaEventPublisher) {}
	async handle(cpId: string, payload: any): Promise<void> {
		const event: Envelope<StatusNotification> = {
			ts: Date.now(),
			data: { cpId, payload },
		};
		await this.publisher.publish(Topics.StatusNotification, event);
	}
}
