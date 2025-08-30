# service-adapter — Kafka integration and handlers

Overview
- The adapter accepts OCPP 1.6/2.0.1/2.1 via WebSocket, validates/authenticates, and forwards events to Kafka for cross-service validation and processing.
- All outward interactions are funneled through handler classes under `src/adapter/handlers/*` for clean separation.

Kafka module
- `KafkaClientService`: lazy-connects to Kafka using dynamic import of `kafkajs` so the app can still run without Kafka installed.
- `KafkaEventPublisher`: one-way event publisher.
- `KafkaRpcService`: simple request/response over Kafka using `correlationId` and `replyTopic` headers.

Env
- KAFKA_BROKERS: comma-separated list (e.g., `broker1:9092,broker2:9092`)
- KAFKA_CLIENT_ID: default `service-adapter`
- KAFKA_GROUP_ID: default `<clientId>-group`
- KAFKA_REPLY_TOPIC: default `adapter.reply`

Topics (proposed)
- Handshake validation (RPC): `auth.handshake.validate`
  - Request: `{ cpId, tenant?: string, basicPassword?: string, remoteIp?: string }`
  - Response: `{ ok: boolean, reason?: string, tenant?: string }`
- Authorize (RPC): `auth.ocpp16.authorize`
  - Request: `{ cpId, payload }` (payload is OCPP Authorize.req)
  - Response: `{ idTagInfo: { status: 'Accepted'|'Blocked'|'Expired'|'Invalid'|'ConcurrentTx' } }`
- Fire-and-forget events:
  - `ocpp16.bootNotification`, `ocpp16.heartbeat`, `ocpp16.statusNotification`, `ocpp16.meterValues`, `ocpp16.startTransaction`, `ocpp16.stopTransaction`

Handlers
- `AuthHandler`: handshake validation via Kafka RPC (fallback to local policy when Kafka disabled/unavailable)
- `AuthorizeHandler`: OCPP Authorize via Kafka RPC to service-auth
- `BootHandler`, `HeartbeatHandler`, `StatusHandler`, `MeterValuesHandler`, `StartTransactionHandler`, `StopTransactionHandler`: publish to Kafka topics

Wire-up
- AppModule imports `KafkaModule`, `HandlersModule`, `OcppModule`
- `AdapterService` injects handlers and registers them with `OcppServerService`

Notes
- When Kafka is disabled (no KAFKA_BROKERS or kafkajs not installed), the adapter logs a warning and falls back to the local policy: basic auth check and permissive defaults for non-critical events.
- Add `kafkajs` to `dependencies` and create the Kafka topics in your broker to enable full flow.
