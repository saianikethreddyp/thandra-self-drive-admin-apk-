import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { doc, updateDoc, writeBatch } from 'firebase/firestore';
import { confirmAction } from '../dialogs';
import { db } from '../firebase';
import { CONTENT_MAX, useLayout } from '../layout';
import { colors, font, radius, space } from '../theme';
import type { Booking, DeletionRequest } from '../types';
import { Button, Card, Empty, Icon, Input, Segmented, Status, Text } from '../ui';
import { ADMIN_NAME, dueDate, errMsg, fmtDate, fmtDateTime, maskAadhaar, normalizePhone } from '../utils';

type Tab = 'pending' | 'completed' | 'rejected';

export function DeletionsScreen({ requests, bookings, onOpenBooking, onBookingsDeleted }: {
  requests: DeletionRequest[]; bookings: Booking[];
  onOpenBooking: (id: string) => void; onBookingsDeleted: (ids: string[]) => void;
}) {
  const { pad } = useLayout();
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
      Alert.alert('Deletion failed, nothing was changed', errMsg(e));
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
      <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: space.xxl, width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' }}>
        <Text v="title">Deletion requests</Text>
        <Text v="secondary" style={{ marginBottom: space.lg }}>From the app's Delete My Data form. Complete each within 7 business days</Text>
        <View style={{ marginBottom: space.lg }}>
          <Segmented<Tab> value={tab} onChange={setTab} options={[
            { key: 'pending', label: 'Pending', count: by.pending.length },
            { key: 'completed', label: 'Completed', count: by.completed.length },
            { key: 'rejected', label: 'Rejected', count: by.rejected.length },
          ]} />
        </View>

        {items.length === 0 ? <Empty text={tab === 'pending' ? 'No pending requests' : 'Nothing here yet'} /> : items.map((r) => {
          if (tab !== 'pending') {
            const done = r.status === 'completed';
            return (
              <Card key={r.id} style={{ gap: space.sm }}>
                <Head r={r} />
                <Status tone={done ? 'done' : 'off'} text={done ? 'Completed' : 'Rejected'} />
                <Text v="caption">
                  {`Requested ${fmtDateTime(r.createdAt)}\nClosed ${fmtDateTime(r.closedAt)} by ${r.closedBy || '—'}`}
                  {done ? `\n${r.deletedBookings ?? 0} booking(s) deleted` : ''}
                  {!done && r.rejectReason ? `\nReason: ${r.rejectReason}` : ''}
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
            <Card key={r.id} style={{ gap: space.sm }}>
              <Head r={r} />
              <Status tone={overdue ? 'overdue' : 'due'} text={(overdue ? 'Overdue since ' : 'Delete by ') + fmtDate(due)} />
              <Text v="caption">
                {`Requested ${fmtDateTime(r.createdAt)} · ${r.platform || 'unknown'}\n${matches.length} matching booking(s), ${contactsTotal} uploaded contact(s)`}
              </Text>
              {matches.map((b) => (
                <Pressable key={b.id} onPress={() => onOpenBooking(b.id)}
                  style={({ pressed }) => ({
                    flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md,
                    borderRadius: radius.control, backgroundColor: pressed ? colors.control : colors.raised,
                  })}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text v="label">{b.form?.fullName || '—'}</Text>
                    <Text v="caption">
                      {[b.branch, [b.form?.carName, b.form?.carPlate].filter(Boolean).join(' · '), fmtDate(b.form?.startDate)].filter(Boolean).join(' · ')}
                    </Text>
                    <Text v="caption" style={{ fontFamily: font.mono, fontSize: 12 }}>
                      {maskAadhaar(b.form?.aadhar)} · {Array.isArray(b.deviceContacts) ? b.deviceContacts.length : 0} contacts
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={16} color={colors.textMuted} />
                </Pressable>
              ))}
              <View style={{ marginTop: space.sm, gap: space.sm }}>
                {matches.length
                  ? <Button variant="danger" icon="trash-2" disabled={isBusy} loading={isBusy}
                      title={`Delete ${matches.length} booking(s) and complete`} onPress={() => complete(r)} />
                  : <Button variant="primary" disabled={isBusy} title="No data found · mark completed" onPress={() => complete(r)} />}
                <Button disabled={isBusy} title="Reject" onPress={() => { setReason(''); setRejecting(r); }} />
              </View>
            </Card>
          );
        })}
      </ScrollView>

      <Modal visible={!!rejecting} transparent animationType="fade" onRequestClose={() => setRejecting(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: space.xl }}>
          <View style={{ backgroundColor: colors.surface, borderRadius: radius.sheet, padding: space.xl, gap: space.md, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
            <Text v="heading">Reject request for {rejecting?.phone}</Text>
            <Text v="secondary">Add a reason, for example: could not verify the number</Text>
            <Input value={reason} onChangeText={setReason} autoFocus multiline style={{ minHeight: 72, textAlignVertical: 'top' }} />
            <View style={{ flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' }}>
              <Button title="Cancel" onPress={() => setRejecting(null)} />
              <Button variant="danger" title="Reject" onPress={submitReject} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

function Head({ r }: { r: DeletionRequest }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
      <Text v="mono" style={{ fontSize: 16 }}>{r.phone}</Text>
      <Text v="secondary" numberOfLines={1} style={{ flex: 1 }}>{r.fullName || 'No name given'}</Text>
    </View>
  );
}
