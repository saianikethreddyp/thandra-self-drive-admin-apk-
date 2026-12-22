import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { colors, radius } from '../theme';
import type { Booking, DeletionRequest } from '../types';
import { Badge, Button, Card, Chip, Empty, Input, text } from '../ui';
import { ADMIN_NAME, dueDate, errMsg, fmtDate, fmtDateTime, maskAadhaar, normalizePhone } from '../utils';
import { confirmAction } from '../dialogs';

type Tab = 'pending' | 'completed' | 'rejected';

export function DeletionsScreen({ requests, bookings, onOpenBooking, onBookingsDeleted }: {
  requests: DeletionRequest[]; bookings: Booking[];
  onOpenBooking: (id: string) => void; onBookingsDeleted: (ids: string[]) => void;
}) {
  const [tab, setTab] = useState<Tab>('pending');
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [rejecting, setRejecting] = useState<DeletionRequest | null>(null);
  const [reason, setReason] = useState('');

  const setBusyFor = (id: string, on: boolean) =>
    setBusy((prev) => { const n = new Set(prev); on ? n.add(id) : n.delete(id); return n; });
  const matchingBookings = (r: DeletionRequest) => bookings.filter((b) => normalizePhone(b.form?.phone) === r.phone);

  const by: Record<Tab, DeletionRequest[]> = { pending: [], completed: [], rejected: [] };
  for (const r of requests) (by[r.status as Tab] || by.pending).push(r);
  by.pending.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  for (const k of ['completed', 'rejected'] as Tab[])
    by[k].sort((a, b) => String(b.closedAt || b.createdAt).localeCompare(String(a.closedAt || a.createdAt)));

  const complete = async (r: DeletionRequest) => {
    const matches = matchingBookings(r);
    const ok = await confirmAction(
      matches.length ? 'Delete bookings?' : 'Mark completed?',
      matches.length
        ? `Permanently delete ${matches.length} booking(s) for ${r.phone}, including Aadhaar, licence, address and uploaded contacts?\n\nThis cannot be undone.`
        : `No bookings found for ${r.phone}. Mark this request as completed?`,
      matches.length ? 'Delete' : 'Mark completed',
    );
    if (!ok) return;
    setBusyFor(r.id, true);
    try {
      // One batch: the bookings are deleted and the request is closed together, or nothing changes.
      const batch = writeBatch(db);
      for (const b of matches) batch.delete(doc(db, 'bookings', b.id));
      batch.update(doc(db, 'deletion_requests', r.id), {
        status: 'completed', closedAt: new Date().toISOString(), closedBy: ADMIN_NAME,
        deletedBookings: matches.length, deletedBookingIds: matches.map((b) => b.id),
      });
      await batch.commit();
      onBookingsDeleted(matches.map((b) => b.id));
    } catch (e) {
      Alert.alert('Deletion failed, nothing was changed.', errMsg(e));
    } finally { setBusyFor(r.id, false); }
  };

  const submitReject = async () => {
    const r = rejecting;
    if (!r) return;
    setRejecting(null);
    setBusyFor(r.id, true);
    try {
      await updateDoc(doc(db, 'deletion_requests', r.id), {
        status: 'rejected', rejectReason: reason.trim(), closedAt: new Date().toISOString(), closedBy: ADMIN_NAME,
      });
    } catch (e) { Alert.alert('Could not reject', errMsg(e)); }
    finally { setBusyFor(r.id, false); setReason(''); }
  };

  const items = by[tab];
  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={text.h2}>Data Deletion Requests</Text>
        <Text style={[text.sub, { marginBottom: 14 }]}>Requests from the app's "Delete My Data" form. Must be completed within 7 business days.</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          {(['pending', 'completed', 'rejected'] as Tab[]).map((t) => (
            <Chip key={t} active={tab === t} onPress={() => setTab(t)}
              title={`${t[0].toUpperCase()}${t.slice(1)} ${by[t].length}`} />
          ))}
        </View>
        {items.length === 0 ? <Empty text={tab === 'pending' ? 'No pending deletion requests.' : 'Nothing here yet.'} /> : items.map((r) => {
          if (tab !== 'pending') {
            const done = r.status === 'completed';
            return (
              <Card key={r.id}>
                <Row r={r} badge={<Badge tone={done ? 'done' : 'off'} text={done ? 'Completed' : 'Rejected'} />} named={!!r.fullName} />
                <Text style={[text.muted, { marginTop: 4 }]}>
                  {`Requested ${fmtDateTime(r.createdAt)} · closed ${fmtDateTime(r.closedAt)} by ${r.closedBy || '—'}`}
                  {done ? ` · ${r.deletedBookings ?? 0} booking(s) deleted` : ''}
                  {!done && r.rejectReason ? ` · reason: ${r.rejectReason}` : ''}
                </Text>
              </Card>
            );
          }
          const matches = matchingBookings(r);
          const due = dueDate(r.createdAt);
          const overdue = due < new Date();
          const isBusy = busy.has(r.id);
          const contactsTotal = matches.reduce((n, b) => n + (Array.isArray(b.deviceContacts) ? b.deviceContacts.length : 0), 0);
          return (
            <Card key={r.id}>
              <Row r={r} named={!!r.fullName} badge={<Badge tone={overdue ? 'overdue' : 'due'} text={(overdue ? 'Overdue since ' : 'Delete by ') + fmtDate(due)} />} />
              <Text style={[text.muted, { marginTop: 4 }]}>
                {`Requested ${fmtDateTime(r.createdAt)} · ${r.platform || 'unknown'} · ${matches.length} matching booking(s), ${contactsTotal} uploaded contact(s)`}
              </Text>
              {matches.map((b) => (
                <Pressable key={b.id} onPress={() => onOpenBooking(b.id)}
                  style={{ marginTop: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.bg }}>
                  <Text style={{ fontWeight: '600', fontSize: 14 }}>{b.form?.fullName || '—'} · {b.form?.phone || '—'}</Text>
                  <Text style={text.muted}>
                    {[b.branch, [b.form?.carName, b.form?.carPlate].filter(Boolean).join(' · '), fmtDate(b.form?.startDate)].filter(Boolean).join(' · ')}
                  </Text>
                  <Text style={text.muted}>
                    Aadhaar {maskAadhaar(b.form?.aadhar)} · {Array.isArray(b.deviceContacts) ? b.deviceContacts.length : 0} contacts
                  </Text>
                </Pressable>
              ))}
              <View style={{ marginTop: 14, gap: 8 }}>
                {matches.length
                  ? <Button variant="danger" disabled={isBusy} loading={isBusy} title={isBusy ? 'Deleting…' : `Delete ${matches.length} booking(s) & mark completed`} onPress={() => complete(r)} />
                  : <Button variant="primary" disabled={isBusy} title="No data found · mark completed" onPress={() => complete(r)} />}
                <Button disabled={isBusy} title="Reject" onPress={() => { setReason(''); setRejecting(r); }} />
              </View>
            </Card>
          );
        })}
      </ScrollView>

      <Modal visible={!!rejecting} transparent animationType="fade" onRequestClose={() => setRejecting(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: colors.card, borderRadius: radius.xl, padding: 20 }}>
            <Text style={text.h3}>Reject the deletion request for {rejecting?.phone}?</Text>
            <Text style={[text.muted, { marginVertical: 8 }]}>Enter a reason (for example: could not verify the number):</Text>
            <Input value={reason} onChangeText={setReason} autoFocus multiline />
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
              <Button title="Cancel" onPress={() => setRejecting(null)} />
              <Button variant="danger" title="Reject" onPress={submitReject} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

function Row({ r, badge, named }: { r: DeletionRequest; badge: React.ReactNode; named: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>{r.phone}</Text>
      <Text style={[text.muted, { flex: 1 }]} numberOfLines={1}>{named ? `· ${r.fullName}` : r.status === 'pending' || !r.status ? '· no name given' : ''}</Text>
      {badge}
    </View>
  );
}
