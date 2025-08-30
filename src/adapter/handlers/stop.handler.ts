import { Injectable } from '@nestjs/common';
import { KafkaEventPublisher } from '../../kafka/kafkaPublisher.service';
import {
	Topics,
	Envelope,
	StopTransactionRequest,
	StopTransactionResult,
} from '@plugind/contracts';

@Injectable()
export class StopTransactionHandler {
	constructor(private readonly publisher: KafkaEventPublisher) {}
	async handle(cpId: string, payload: any): Promise<StopTransactionResult> {
		const correlationId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
		const event: Envelope<StopTransactionRequest> = {
			correlationId,
			ts: Date.now(),
			data: { cpId, payload },
		};
		await this.publisher.publish(Topics.StopTransactionRequest, event);
		return { cpId, idTagInfo: { status: 'Accepted' } };
	}
}
