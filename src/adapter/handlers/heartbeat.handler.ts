import { Injectable } from '@nestjs/common';
import { KafkaEventPublisher } from '../../kafka/kafkaPublisher.service';
import { Topics } from '@plugind/contracts';

@Injectable()
export class HeartbeatHandler {
	constructor(private readonly publisher: KafkaEventPublisher) {}
	async handle(cpId: string): Promise<void> {
		await this.publisher.publish(Topics.HeartbeatReceived, {
			ts: Date.now(),
			data: { cpId },
		});
	}
}
