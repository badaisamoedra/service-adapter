import { Injectable, Logger } from '@nestjs/common';
import { KafkaRpcService } from '../../kafka/kafkaRpc.service';
import {
	Topics,
	Envelope,
	AuthorizeRequest,
	AuthorizeResult,
} from '@plugind/contracts';

@Injectable()
export class AuthorizeHandler {
	private readonly logger = new Logger(AuthorizeHandler.name);
	constructor(private readonly rpc: KafkaRpcService) {}

	async handle(
		cpId: string,
		payload: any,
	): Promise<{ idTagInfo: { status: string } }> {
		try {
			const req: Envelope<AuthorizeRequest> = {
				ts: Date.now(),
				data: { cpId, payload },
			};
			const res = (await this.rpc.request(
				Topics.AuthorizeRequest,
				req,
				3000,
				Topics.AuthorizeResult,
			)) as Envelope<AuthorizeResult> | null;
			if (res && res.data && res.data.result && res.data.result.idTagInfo)
				return res.data.result;
		} catch (e: any) {
			this.logger.warn(`Authorize RPC failed: ${e?.message ?? e}`);
		}
		// fallback accept to avoid blocking
		return { idTagInfo: { status: 'Accepted' } };
	}
}
