// Minimal DTOs for OCPP 2.1 CP -> CSMS messages (subset; extend as needed)

export interface NotifyAllowedEnergyTransferDto21 {
  energyTransferMode?: string;
  [k: string]: unknown;
}

export interface NotifyDERAlarmDto21 {
  alarms?: unknown[];
  [k: string]: unknown;
}

export interface NotifyDERStartStopDto21 {
  derControl?: Record<string, unknown>;
  [k: string]: unknown;
}

export interface NotifyPriorityChargingDto21 {
  activated?: boolean;
  [k: string]: unknown;
}

export interface NotifySettlementDto21 {
  id?: string;
  [k: string]: unknown;
}

export interface NotifyWebPaymentStartedDto21 {
  reference?: string;
  [k: string]: unknown;
}
