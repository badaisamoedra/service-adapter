import { Injectable } from '@nestjs/common';
import { KafkaEventPublisher } from '../../kafka/kafkaPublisher.service';
import { Topics, Envelope, MeterValues } from '@plugind/contracts';

@Injectable()
export class MeterValuesHandler {
	constructor(private readonly publisher: KafkaEventPublisher) {}
	async handle(cpId: string, payload: any): Promise<void> {
		const event: Envelope<MeterValues> = {
			ts: Date.now(),
			data: { cpId, payload },
		};
		await this.publisher.publish(Topics.MeterValues, event);
	}
}
