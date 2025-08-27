import type { ServerOptions } from 'ws';

export interface OcppServerOptions {
	wssOptions?: ServerOptions;
	protocols?: string[];
	callTimeoutMs?: number;
	pingIntervalMs?: number;
	deferPingsOnActivity?: boolean;
	respondWithDetailedErrors?: boolean;
	callConcurrency?: number;
	maxBadMessages?: number;
	strictMode?: boolean | string[];
	strictModeValidators?: any[];
}

export interface OcppClientOptions {
	// Placeholder for future client settings
}

export interface IHandlersOption {
	messageId?: string;
	method?: string;
	params?: Record<string, any>;
	signal?: AbortSignal;
	reply?: unknown;
}

export type AuthAccept = (
	session?: Record<string, any>,
	protocol?: string | false,
) => void;
export type AuthReject = (code?: number, message?: string) => void;
export type AuthCallback = (
	accept: AuthAccept,
	reject: AuthReject,
	handshake: Record<string, any>,
	signal: AbortSignal,
) => void | Promise<void>;
