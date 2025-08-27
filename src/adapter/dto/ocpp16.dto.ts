// Minimal DTOs for OCPP 1.6 CP -> CSMS messages

export interface BootNotificationDto16 {
  chargePointVendor: string;
  chargePointModel: string;
  chargePointSerialNumber?: string;
  chargeBoxSerialNumber?: string;
  firmwareVersion?: string;
  iccid?: string;
  imsi?: string;
  meterSerialNumber?: string;
  meterType?: string;
  [k: string]: unknown;
}

export interface HeartbeatDto16 {}

export interface StatusNotificationDto16 {
  connectorId: number;
  errorCode: string;
  status: string;
  info?: string;
  timestamp?: string;
  vendorId?: string;
  vendorErrorCode?: string;
  [k: string]: unknown;
}

export interface StartTransactionDto16 {
  connectorId: number;
  idTag: string;
  meterStart: number;
  reservationId?: number;
  timestamp: string; // ISO 8601
  [k: string]: unknown;
}

export interface StopTransactionDto16 {
  meterStop: number;
  timestamp: string; // ISO 8601
  transactionId: number;
  idTag?: string;
  reason?: string;
  transactionData?: unknown[];
  [k: string]: unknown;
}

export interface MeterValuesDto16 {
  connectorId: number;
  transactionId?: number;
  meterValue: Array<{ timestamp: string; sampledValue: Array<Record<string, unknown>> }>;
  [k: string]: unknown;
}

export interface AuthorizeDto16 {
  idTag: string;
  [k: string]: unknown;
}

export interface DataTransferDto16 {
  vendorId: string;
  messageId?: string;
  data?: unknown;
  [k: string]: unknown;
}

export interface DiagnosticsStatusNotificationDto16 {
  status: string; // Uploading, Uploaded, etc.
  [k: string]: unknown;
}

export interface FirmwareStatusNotificationDto16 {
  status: string; // Downloaded, DownloadFailed, Installed, etc.
  [k: string]: unknown;
}
