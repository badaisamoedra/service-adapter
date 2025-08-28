import type { BootNotificationDto16 } from '../dto/ocpp16.dto';

// Hardcoded policy data. Replace with DB-backed lookups later.
export const AllowedCPs = new Set<string>(['PLUGIND01', 'PLUGIND02']);

// cpId -> tenantId mapping
export const CP_TENANT: Record<string, string> = {
	PLUGIND01: 'tenantA',
	CP_123: 'tenantA',
};

export const AllowedTenants = new Set<string>(['tenantA']);

// cpId -> password (for Basic auth), bytes or utf8 string allowed
export const CP_PASSWORD: Record<string, string> = {
	PLUGIND01: 'secret',
	CP_123: 'secret',
};

// Allowed client certificate fingerprints (hex) or subject CNs
export const AllowedClientCerts = {
	fingerprints: new Set<string>([
		// 'ab:cd:ef:...'
	]),
	subjects: new Set<string>([
		// 'CN=PLUGIND01'
	]),
};

// IP allowlist: CIDR or exact IPv4/IPv6 strings
export const AllowedIPs = ['127.0.0.1/32', '::1/128'];

// Firmware/Model restrictions
export const AllowedModelsByCP: Record<
	string,
	{ vendor?: string[]; model?: string[]; firmware?: string[] }
> = {
	PLUGIND01: { vendor: ['ACME', 'DemoVendor'], model: ['ModelX', 'ModelY'] },
};

function parseIPv4(s: string): number | null {
	const m = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
	if (!m) return null;
	const parts = m.slice(1).map((x) => parseInt(x, 10));
	if (parts.some((n) => n < 0 || n > 255)) return null;
	return (
		((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]
	);
}

function matchIPv4(ip: string, cidr: string): boolean {
	const [net, plenStr] = cidr.split('/');
	const plen = parseInt(plenStr ?? '32', 10);
	const ipN = parseIPv4(ip);
	const netN = parseIPv4(net);
	if (ipN == null || netN == null || isNaN(plen)) return false;
	const mask = plen === 0 ? 0 : (~0 << (32 - plen)) >>> 0;
	return (ipN & mask) === (netN & mask);
}

export function isIpAllowed(remoteAddress?: string): boolean {
	if (!remoteAddress) return false;
	// Strip IPv6 zone or brackets
	const ip = remoteAddress.replace(/^\[(.*)\]$/, '$1');
	// Quick allow exact
	if (AllowedIPs.includes(ip)) return true;
	// CIDR for IPv4 only here; extend as needed
	return AllowedIPs.some((entry) =>
		entry.includes('/') ? matchIPv4(ip, entry) : entry === ip,
	);
}

export function validateCpId(cpId: string): boolean {
	return AllowedCPs.has(cpId);
}

export function validateTenant(cpId: string, tenant?: string | null): boolean {
	const t = tenant ?? CP_TENANT[cpId];
	return !!t && AllowedTenants.has(t);
}

export function validateBasicAuth(
	cpId: string,
	password?: Buffer | string | null,
): boolean {
	console.log('password ==>', password);
	if (password == null) return false;
	const expected = CP_PASSWORD[cpId];
	if (!expected) return false;
	if (Buffer.isBuffer(password))
		return password.equals(Buffer.from(expected, 'utf8'));
	return password === expected;
}

export function validateClientCert(req: any): boolean {
	try {
		const sock = req?.socket;
		if (!sock || typeof sock.getPeerCertificate !== 'function') return true; // if not TLS, skip
		// In mTLS, authorized flag indicates cert verified by CA
		if (sock.authorized === false) return false;
		const cert = sock.getPeerCertificate?.(true);
		if (!cert || Object.keys(cert).length === 0) return false;
		if (cert.fingerprint256 && AllowedClientCerts.fingerprints.size > 0) {
			if (AllowedClientCerts.fingerprints.has(cert.fingerprint256))
				return true;
		}
		const subj = cert.subject?.CN ? `CN=${cert.subject.CN}` : undefined;
		if (subj && AllowedClientCerts.subjects.size > 0) {
			if (AllowedClientCerts.subjects.has(subj)) return true;
		}
		// If lists empty, accept mTLS-authenticated certs by default
		return (
			AllowedClientCerts.fingerprints.size === 0 &&
			AllowedClientCerts.subjects.size === 0
		);
	} catch {
		return false;
	}
}

export function validateBootInfo(
	cpId: string,
	payload: Partial<BootNotificationDto16>,
): boolean {
	const cfg = AllowedModelsByCP[cpId];
	if (!cfg) return true; // no restriction
	const vendorOk = cfg.vendor
		? cfg.vendor.includes(String(payload.chargePointVendor ?? ''))
		: true;
	const modelOk = cfg.model
		? cfg.model.includes(String(payload.chargePointModel ?? ''))
		: true;
	// firmware optional; you can add similar logic for firmware check
	return vendorOk && modelOk;
}
