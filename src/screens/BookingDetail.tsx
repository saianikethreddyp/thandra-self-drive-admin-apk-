import React, { useState } from 'react';
import { Alert, Modal, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { exportProfile } from '../profilePdf';
import { colors, font, radius, space } from '../theme';
import type { Booking } from '../types';
import { Button, FieldGroup, IconButton, Input, Plate, Text } from '../ui';
import { contactName, errMsg, fmtDate, fmtDateTime, fmtTime } from '../utils';

/** The booking's full details. Used inside a sheet on phones and as the right-hand pane on wide screens. */
export function BookingDetailBody({ booking: b, onDelete, onClose }: {
  booking: Booking; onDelete: (b: Booking) => void; onClose?: () => void;
}) {
  const [q, setQ] = useState('');
  const [exporting, setExporting] = useState(false);
  const f = b.form || {};
  const contacts = Array.isArray(b.deviceContacts) ? b.deviceContacts : [];
  const qq = q.trim().toLowerCase();
  const items = contacts.filter((c) => !qq
    || String(c.name || '').toLowerCase().includes(qq)
    || (c.phoneNumbers || []).some((p) => String(p.number || '').includes(qq)));

  const doExport = async () => {
    setExporting(true);
    try { await exportProfile(b); }
    catch (e) { Alert.alert('Export failed', errMsg(e)); }
    finally { setExporting(false); }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: space.xxl * 2, width: '100%', maxWidth: 720, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md }}>
        <View style={{ flex: 1, gap: space.md }}>
          <Text v="caption">Booking verification</Text>
          <Text v="title">{f.fullName || 'Customer'}</Text>
          <Plate value={f.carPlate} />
        </View>
        {onClose ? <IconButton name="x" label="Close" onPress={onClose} /> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg, flexWrap: 'wrap' }}>
        <Button title="Export PDF" icon="share" onPress={doExport} loading={exporting} />
        <Button variant="ghostDanger" icon="trash-2" title="Delete" onPress={() => onDelete(b)} />
      </View>

      <FieldGroup title="Customer" rows={[
        ['Full name', f.fullName], ['Phone', f.phone, true], ['Aadhaar', f.aadhar, true],
        ['Driving licence', f.license, true], ['Address', f.address],
        ['Emergency reference', f.emergencyContact || 'Direct Contact'],
      ]} />
      <FieldGroup title="Trip" rows={[
        ['Hub', b.branch], ['Vehicle', [f.carName, f.carPlate && `(${f.carPlate})`].filter(Boolean).join(' ')],
        ['From', f.fromDest], ['To', f.toDest],
        ['Trip start', `${fmtDate(f.startDate)} ${fmtTime(f.startTime)}`],
        ['Trip end', `${fmtDate(f.endDate)} ${fmtTime(f.endTime)}`],
      ]} />
      <FieldGroup title="Booking" rows={[['Booked at', fmtDateTime(b.createdAt)], ['Booking ID', b.id, true]]} />

      <View style={{ marginTop: space.xl, gap: space.md }}>
        <Text v="caption" style={{ fontFamily: font.medium }}>Emergency directory · {contacts.length}</Text>
        <Input value={q} onChangeText={setQ} icon="search" placeholder="Search name or number" autoCorrect={false} />
        {items.length ? (
          <View style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hairline, borderRadius: radius.control + space.xs, overflow: 'hidden' }}>
            {items.map((c, i) => (
              <View key={i} style={[{ paddingHorizontal: space.lg, paddingVertical: space.md }, i > 0 && { borderTopWidth: 1, borderTopColor: colors.hairline }]}>
                <Text v="label">{contactName(c)}</Text>
                {(c.phoneNumbers || []).map((p, j) => <Text key={j} v="mono" style={{ fontSize: 13, color: colors.textMuted }} selectable>{p.number}</Text>)}
              </View>
            ))}
          </View>
        ) : (
          <Text v="secondary">{contacts.length ? 'No matching contacts' : 'No contacts uploaded with this booking'}</Text>
        )}
      </View>
    </ScrollView>
  );
}

export function BookingDetail({ booking, visible, onClose, onDelete }: {
  booking: Booking | null; visible: boolean; onClose: () => void; onDelete: (b: Booking) => void;
}) {
  return (
    <Modal visible={visible && !!booking} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {booking ? (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
          <BookingDetailBody key={booking.id} booking={booking} onDelete={onDelete} onClose={onClose} />
        </SafeAreaView>
      ) : null}
    </Modal>
  );
}
