import { Injectable } from '@nestjs/common';
import { KafkaClientService } from './kafkaClient.service';

@Injectable()
export class KafkaEventPublisher {
	constructor(private readonly kafka: KafkaClientService) {}

	async publish(topic: string, event: any): Promise<void> {
		console.log('publishing to topic', topic);
		console.log('publishing to event', event);
		await this.kafka.publish(topic, event);
	}
}
