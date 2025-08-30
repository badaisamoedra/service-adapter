import { Injectable } from '@nestjs/common';
import { KafkaEventPublisher } from '../../kafka/kafkaPublisher.service';
import {
	Topics,
	Envelope,
	StartTransactionRequest,
	StartTransactionResult,
} from '@plugind/contracts';

@Injectable()
export class StartTransactionHandler {
	constructor(private readonly publisher: KafkaEventPublisher) {}
	async handle(cpId: string, payload: any): Promise<StartTransactionResult> {
		const correlationId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
		const event: Envelope<StartTransactionRequest> = {
			correlationId,
			ts: Date.now(),
			data: { cpId, payload },
		};
		await this.publisher.publish(Topics.StartTransactionRequest, event);
		// Adapter can decide to return provisional Accepted; result is emitted asynchronously on StartTransactionResult topic
		return {
			cpId,
			transactionId: Math.floor(Math.random() * 10000),
			idTagInfo: { status: 'Accepted' },
		};
	}
}
