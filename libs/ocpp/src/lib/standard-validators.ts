import { createValidator } from './validator';
import ocpp16 from './schemas/ocpp1_6.json';
import ocpp201 from './schemas/ocpp2_0_1.json';
import ocpp21 from './schemas/ocpp2_1.json';

const validators = [
	createValidator('ocpp1.6', ocpp16 as any),
	createValidator('ocpp2.0.1', ocpp201 as any),
	createValidator('ocpp2.1', ocpp21 as any),
];

export = validators;
