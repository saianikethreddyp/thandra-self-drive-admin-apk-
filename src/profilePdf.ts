import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { Booking } from './types';
import { contactName, fmtDate, fmtDateTime, fmtTime } from './utils';

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Builds one customer's profile (including the uploaded contacts) as a PDF and opens the share sheet. */
export async function exportProfile(b: Booking) {
  const f = b.form || {};
  const contacts = Array.isArray(b.deviceContacts) ? b.deviceContacts : [];
  const section = (title: string, rows: [string, string | undefined][]) =>
    `<h3>${esc(title)}</h3><table class="kv">${rows
      .map(([k, v]) => `<tr><td class="k">${esc(k)}</td><td>${esc(v || '—')}</td></tr>`).join('')}</table>`;

  const html = `<html><head><meta charset="utf-8"><style>
    body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #171717; font-size: 12px; padding: 12px; }
    .muted { color: #737373; } h1 { font-size: 22px; margin: 2px 0 4px; }
    h3 { font-size: 14px; margin: 20px 0 0; color: #171717; break-after: avoid; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    td, th { padding: 5px 8px; border-bottom: 1px solid #E5E5E5; text-align: left; vertical-align: top; word-break: break-word; }
    th { color: #737373; font-size: 10px; text-transform: uppercase; }
    td.k { width: 32%; color: #737373; } tr { break-inside: avoid; }
  </style></head><body>
    <div class="muted">Thandra Self Drive Cars · Customer profile</div>
    <h1>${esc(f.fullName || 'Customer')}</h1>
    <div class="muted">Exported ${esc(fmtDateTime(new Date()))} · Confidential</div>
    ${section('Customer', [
      ['Full name', f.fullName], ['Phone', f.phone], ['Aadhaar', f.aadhar],
      ['Driving licence', f.license], ['Address', f.address],
      ['Emergency reference', f.emergencyContact || 'Direct Contact'],
    ])}
    ${section('Trip', [
      ['Hub', b.branch], ['Vehicle', f.carName], ['Car plate', f.carPlate],
      ['From', f.fromDest], ['To', f.toDest],
      ['Trip start', `${fmtDate(f.startDate)} ${fmtTime(f.startTime)}`],
      ['Trip end', `${fmtDate(f.endDate)} ${fmtTime(f.endTime)}`],
    ])}
    ${section('Booking', [['Booked at', fmtDateTime(b.createdAt)], ['Booking ID', b.id]])}
    <h3>Contacts (${contacts.length})</h3>
    ${contacts.length
      ? `<table><thead><tr><th>#</th><th>Name</th><th>Phone numbers</th></tr></thead><tbody>${contacts
          .map((c, i) => `<tr><td>${i + 1}</td><td>${esc(contactName(c))}</td><td>${esc(
            (c.phoneNumbers || []).map((n) => n.number).filter(Boolean).join(', ') || '—')}</td></tr>`).join('')}</tbody></table>`
      : '<div class="muted">No contacts uploaded with this booking.</div>'}
  </body></html>`;

  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Customer profile' });
  } else {
    throw new Error('Sharing is not available on this device.');
  }
}
