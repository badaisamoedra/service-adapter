import { Global, Module } from '@nestjs/common';
import { KafkaClientService } from './kafkaClient.service';
import { KafkaRpcService } from './kafkaRpc.service';
import { KafkaEventPublisher } from './kafkaPublisher.service';

@Global()
@Module({
    providers: [KafkaClientService, KafkaRpcService, KafkaEventPublisher],
    exports: [KafkaClientService, KafkaRpcService, KafkaEventPublisher],
})
export class KafkaModule {}
