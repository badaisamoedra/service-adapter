import { Injectable, Logger } from '@nestjs/common';
import { KafkaRpcService } from '../../kafka/kafkaRpc.service';

export interface HandshakeValidationRequest {
	cpId: string;
	tenant?: string | null;
	basicPassword?: string | null;
	remoteIp?: string | null;
}
export interface HandshakeValidationResponse {
	ok: boolean;
	reason?: string;
	tenant?: string | null;
}

@Injectable()
export class AuthHandler {
	private readonly logger = new Logger(AuthHandler.name);
	constructor(private readonly rpc: KafkaRpcService) {}

	async validateHandshake(
		req: HandshakeValidationRequest,
	): Promise<HandshakeValidationResponse | null> {
		try {
			const res = await this.rpc.request(
				'auth.handshake.validate',
				req,
				3000,
			);
			if (!res) return null; // Kafka disabled or no response
			return res as HandshakeValidationResponse;
		} catch (e: any) {
			this.logger.warn(
				`Kafka RPC failed for handshake: ${e?.message ?? e}`,
			);
			return null;
		}
	}
}
