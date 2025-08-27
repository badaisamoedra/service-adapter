import * as errors from './errors';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const packageJson = require('../../../../package.json');

const rpcErrorLUT: Record<string, new (message?: string) => errors.RPCError> = {
	GenericError: errors.RPCGenericError,
	NotImplemented: errors.RPCNotImplementedError,
	NotSupported: errors.RPCNotSupportedError,
	InternalError: errors.RPCInternalError,
	ProtocolError: errors.RPCProtocolError,
	SecurityError: errors.RPCSecurityError,
	FormationViolation: errors.RPCFormationViolationError,
	FormatViolation: errors.RPCFormatViolationError,
	PropertyConstraintViolation: errors.RPCPropertyConstraintViolationError,
	OccurenceConstraintViolation: errors.RPCOccurenceConstraintViolationError,
	OccurrenceConstraintViolation: errors.RPCOccurrenceConstraintViolationError,
	TypeConstraintViolation: errors.RPCTypeConstraintViolationError,
	MessageTypeNotSupported: errors.RPCMessageTypeNotSupportedError,
	RpcFrameworkError: errors.RPCFrameworkError,
};

export function getPackageIdent(): string {
	return `${packageJson.name}/${packageJson.version} (${process.platform})`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getErrorPlainObject(err: any): any {
	try {
		return JSON.parse(JSON.stringify(err, Object.getOwnPropertyNames(err)));
	} catch (e) {
		return {
			stack: err.stack,
			message: err.message,
		};
	}
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createRPCError(
	type: string,
	message?: string,
	details?: any,
): errors.RPCError {
	const E = rpcErrorLUT[type] ?? errors.RPCGenericError;
	const err = new E(message ?? '');
	(err as any).details = details ?? {};
	return err;
}

export default {
	getErrorPlainObject,
	createRPCError,
	getPackageIdent,
};
