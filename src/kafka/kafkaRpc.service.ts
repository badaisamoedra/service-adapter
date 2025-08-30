import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { KafkaClientService } from './kafkaClient.service';

@Injectable()
export class KafkaRpcService {
    private readonly logger = new Logger(KafkaRpcService.name);
    private replyTopic: string;
    private pending = new Map<string, { resolve: (v: any)=>void; reject: (e: any)=>void; timer: NodeJS.Timeout }>();

    constructor(private readonly kafka: KafkaClientService, private readonly config: ConfigService) {
        this.replyTopic = this.config.get<string>('KAFKA_REPLY_TOPIC') || 'adapter.reply';
    }

    private subscribedTopics = new Set<string>();
    private async ensureSubscribed(topic: string) {
        if (this.subscribedTopics.has(topic)) return;
        await this.kafka.subscribe(topic, async (msg) => {
            try {
                const value = msg.value ? JSON.parse(msg.value.toString('utf8')) : null;
                const correlationId = msg.headers?.['correlationId']?.toString();
                if (!correlationId) return;
                const entry = this.pending.get(correlationId);
                if (!entry) return;
                clearTimeout(entry.timer);
                this.pending.delete(correlationId);
                entry.resolve(value);
            } catch (e) {
                this.logger.error(`Failed to process reply on ${topic}: ${e?.message ?? e}`);
            }
        });
        this.subscribedTopics.add(topic);
    }

    async request(topic: string, payload: any, timeoutMs = 3000, responseTopic?: string): Promise<any> {
        await this.kafka.ensure();
        if (!this.kafka.isEnabled()) {
            this.logger.warn(`Kafka disabled; returning null for RPC to ${topic}`);
            return null;
        }
        const replyTopic = responseTopic || this.replyTopic;
        await this.ensureSubscribed(replyTopic);
        const correlationId = randomUUID();
        const timer = setTimeout(() => {
            const entry = this.pending.get(correlationId);
            if (entry) {
                this.pending.delete(correlationId);
                entry.reject(new Error('Kafka RPC timeout'));
            }
        }, timeoutMs);
        const promise = new Promise<any>((resolve, reject) => this.pending.set(correlationId, { resolve, reject, timer }));
        await this.kafka.publish(topic, payload, { correlationId, replyTopic });
        return promise;
    }
}
