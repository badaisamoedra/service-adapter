// Minimal DTOs for OCPP 2.0.1 CP -> CSMS messages (subset; extend as needed)

export interface TransactionEventDto201 {
  eventType?: string; // Started, Updated, Ended
  timestamp?: string;
  triggerReason?: string;
  seqNo?: number;
  transactionInfo?: Record<string, unknown>;
  meterValue?: unknown[];
  [k: string]: unknown;
}

export interface DataTransferDto201 {
  vendorId: string;
  messageId?: string;
  data?: unknown;
  [k: string]: unknown;
}

export interface PublishFirmwareStatusNotificationDto201 {
  status?: string;
  [k: string]: unknown;
}

export interface LogStatusNotificationDto201 {
  status?: string;
  requestId?: number;
  [k: string]: unknown;
}

export interface SecurityEventNotificationDto201 {
  type: string;
  timestamp?: string;
  techInfo?: string;
  [k: string]: unknown;
}

export interface ClearedChargingLimitDto201 {
  evseId?: number;
  chargingLimitSource?: string;
  [k: string]: unknown;
}

export interface NotifyChargingLimitDto201 {
  chargingLimit?: Record<string, unknown>;
  evseId?: number;
  [k: string]: unknown;
}

export interface NotifyCustomerInformationDto201 {
  data?: string;
  seqNo?: number;
  generatedAt?: string;
  [k: string]: unknown;
}

export interface NotifyDisplayMessagesDto201 {
  requestId?: number;
  [k: string]: unknown;
}

export interface NotifyEVChargingNeedsDto201 {
  evseId?: number;
  chargingNeeds?: Record<string, unknown>;
  [k: string]: unknown;
}

export interface NotifyEVChargingScheduleDto201 {
  evseId?: number;
  chargingSchedule?: unknown[];
  [k: string]: unknown;
}

export interface NotifyEventDto201 {
  generatedAt?: string;
  seqNo?: number;
  events?: unknown[];
  [k: string]: unknown;
}

export interface NotifyMonitoringReportDto201 {
  seqNo?: number;
  requestId?: number;
  [k: string]: unknown;
}

export interface NotifyReportDto201 {
  seqNo?: number;
  requestId?: number;
  reportData?: unknown[];
  [k: string]: unknown;
}

export interface CostUpdatedDto201 {
  totalCost?: number;
  transactionId?: string;
  [k: string]: unknown;
}
