import Ajv, { ErrorObject } from 'ajv';
import addFormats from 'ajv-formats';
import { createRPCError } from './util';

const errorCodeLUT: Record<string, string> = {
	maximum: 'FormatViolation',
	minimum: 'FormatViolation',
	maxLength: 'FormatViolation',
	minLength: 'FormatViolation',
	exclusiveMaximum: 'OccurenceConstraintViolation',
	exclusiveMinimum: 'OccurenceConstraintViolation',
	multipleOf: 'OccurenceConstraintViolation',
	maxItems: 'OccurenceConstraintViolation',
	minItems: 'OccurenceConstraintViolation',
	maxProperties: 'OccurenceConstraintViolation',
	minProperties: 'OccurenceConstraintViolation',
	additionalItems: 'OccurenceConstraintViolation',
	required: 'OccurenceConstraintViolation',
	pattern: 'PropertyConstraintViolation',
	propertyNames: 'PropertyConstraintViolation',
	additionalProperties: 'PropertyConstraintViolation',
	type: 'TypeConstraintViolation',
};

export class Validator {
	private _subprotocol: string;
	private _ajv: Ajv;

	constructor(subprotocol: string, ajv: Ajv) {
		this._subprotocol = subprotocol;
		this._ajv = ajv;
	}

	get subprotocol(): string {
		return this._subprotocol;
	}

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	validate(schemaId: string, params: any): boolean {
		const validator = this._ajv.getSchema(schemaId);
		console.log('BERAK ASOY ====>', validator);
		if (!validator) {
			throw createRPCError(
				'ProtocolError',
				`Schema '${schemaId}' is missing from subprotocol schema '${this._subprotocol}'`,
			);
		}

		const res = validator(params);
		if (!res && validator.errors?.length) {
			const [first] = validator.errors as ErrorObject[];
			const rpcErrorCode =
				errorCodeLUT[first.keyword] ?? 'FormatViolation';

			console.log('BERAK ASOY 02 ====>', params, rpcErrorCode);
			throw createRPCError(
				rpcErrorCode,
				this._ajv.errorsText(validator.errors),
				{
					errors: validator.errors,
					data: params,
				},
			);
		}

		return !!res;
	}
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createValidator(subprotocol: string, json: any): Validator {
	console.log('BERAK ASOY 03 ====>');
	const ajv = new Ajv({ strictSchema: false });
	addFormats(ajv as any);
	ajv.addSchema(json);

	ajv.removeKeyword('multipleOf');
	ajv.addKeyword({
		keyword: 'multipleOf',
		type: 'number',
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		compile(schema: any) {
			return (data: number) => {
				const result = data / schema;
				const epsilon = 1e-6; // account for float precision errors
				return Math.abs(Math.round(result) - result) < epsilon;
			};
		},
		errors: false,
		metaSchema: { type: 'number' },
	});

	return new Validator(subprotocol, ajv);
}
