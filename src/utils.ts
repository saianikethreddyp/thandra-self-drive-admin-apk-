import type { DeviceContact } from './types';

export const ADMIN_NAME = 'admin (PIN)';
export const DEFAULT_HUBS = ['Madhapur', 'Dilshuknagar', 'B.N reddy nagar', 'JNTU'];

export const errMsg = (e: unknown) => (e as any)?.message || String(e);

export const toDate = (v?: string | Date | null): Date | null => {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
};
export const fmtDate = (v?: string | Date | null) => {
  const d = toDate(v);
  return d ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
};
export const fmtTime = (v?: string | Date | null) => {
  const d = toDate(v);
  return d ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
};
export const fmtDateTime = (v?: string | Date | null) => {
  const d = toDate(v);
  return d
    ? d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';
};
export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Same rule as the customer app: keep digits, drop a leading 91 / 0, expect 10 digits.
export function normalizePhone(raw?: string): string {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d;
}

// The app promises deletion within 7 business days (Mon to Fri).
export function dueDate(iso: string): Date {
  const d = new Date(iso);
  let added = 0;
  while (added < 7) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) added++;
  }
  return d;
}

export const contactName = (c: DeviceContact) =>
  c.name || [c.firstName, c.lastName].filter(Boolean).join(' ') || '(no name)';

export const maskAadhaar = (a?: string) => {
  const d = String(a || '').replace(/\D/g, '');
  return d ? 'XXXX XXXX ' + d.slice(-4) : '—';
};
