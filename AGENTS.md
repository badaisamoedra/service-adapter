# AGENTS.md — service-adapter quick reference

- Build/lint/test:
  - Build: `yarn build`; Dev: `STAGE=dev yarn start:dev`; Prod: `yarn start:prod`
  - Lint/format: `yarn lint`; `yarn format`
  - Unit tests: `yarn test`; watch: `yarn test:watch`; coverage: `yarn test:cov`
  - Single test: `yarn jest path/to/file.spec.ts -t "test name"`
  - E2E: `yarn test:e2e`; single E2E: `yarn jest --config ./test/jest-e2e.json test/app.e2e-spec.ts -t "name"`; debug: `yarn test:debug`

- Architecture & structure:
  - NestJS app; entry: `src/main.ts`; DI root: `src/app.module.ts` (loads `@nestjs/config`, `OcppLibModule.forRootAsync` using env `STAGE`, `OCPP_PROTOCOLS`, `OCPP_STRICT_MODE`).
  - Adapter feature: `src/adapter` with `adapter.module.ts` (calls `AdapterService.init()` on module init) and `adapter.service.ts` (registers OCPP 1.6/2.0.1/2.1 handlers); DTOs in `src/adapter/dto/*`; optional per-message handlers in `src/adapter/handlers/*`.
  - Library: `libs/ocpp` provides `OcppLibModule` (global), `OcppServerService`/`OcppClientService`; low-level RPC in `libs/ocpp/src/lib/*` using `ws` and JSON schema validators.
  - Tests: Jest config embedded in package.json; E2E config at `test/jest-e2e.json`.
  - No database configured; service exposes a WebSocket OCPP server on `0.0.0.0:9225` (see `AdapterService` -> `OcppServerService.listen`).

- Code style & conventions:
  - TypeScript target ES2021; path alias `@ocpp` -> `libs/ocpp/src` (see `tsconfig.json`). Prefer named exports; Nest file suffixes: `.module.ts`, `.service.ts`; DTO files under `dto/`.
  - Imports: external first, then aliases (`@ocpp`), then relative; use single quotes.
  - Formatting: Prettier (`.prettierrc`): tabs, width 4, semicolons, singleQuote, trailing commas; run `yarn format`.
  - Linting: ESLint (`.eslintrc.js`) with @typescript-eslint; rules disable explicit return types and allow `any` where needed.
  - Error/logging: use Nest `Logger`; RPC helpers available: `createRPCError`, `NOREPLY`; avoid throwing raw errors from handlers—return OCPP error frames when applicable.

- Tooling/rules inventory:
  - No Cursor/Claude/Windsurf/Cline/Goose/Copilot rules detected; no existing AGENTS.md before this file.
  - Nest CLI uses webpack build (`nest-cli.json`).
