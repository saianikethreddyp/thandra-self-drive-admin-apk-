import React, { useState } from 'react';
import { Alert, Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { exportProfile } from '../profilePdf';
import { colors } from '../theme';
import type { Booking } from '../types';
import { Button, Input, KeyValues, text } from '../ui';
import { contactName, errMsg, fmtDate, fmtDateTime, fmtTime } from '../utils';

export function BookingDetail({ booking: b, onClose, onDelete }: {
  booking: Booking | null; onClose: () => void; onDelete: (b: Booking) => void;
}) {
  const [q, setQ] = useState('');
  const [exporting, setExporting] = useState(false);
  const f = b?.form || {};
  const contacts = Array.isArray(b?.deviceContacts) ? b!.deviceContacts! : [];
  const qq = q.trim().toLowerCase();
  const items = contacts.filter((c) => !qq
    || String(c.name || '').toLowerCase().includes(qq)
    || (c.phoneNumbers || []).some((p) => String(p.number || '').includes(qq)));

  const doExport = async () => {
    if (!b) return;
    setExporting(true);
    try { await exportProfile(b); }
    catch (e) { Alert.alert('Export failed', errMsg(e)); }
    finally { setExporting(false); }
  };

  return (
    <Modal visible={!!b} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} onDismiss={() => setQ('')}>
      {b ? (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.card }} edges={['bottom']}>
          <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <Text style={text.h2}>Booking Verification</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button small variant="primary" title="Export PDF" onPress={doExport} loading={exporting} />
                <Button small title="Close" onPress={() => { setQ(''); onClose(); }} />
              </View>
            </View>
            <KeyValues rows={[
              ['Full name', f.fullName], ['Phone', f.phone], ['Aadhaar', f.aadhar],
              ['Driving licence', f.license], ['Address', f.address], ['Hub', b.branch],
              ['Vehicle', [f.carName, f.carPlate && `(${f.carPlate})`].filter(Boolean).join(' ')],
              ['From', f.fromDest], ['To', f.toDest],
              ['Trip start', `${fmtDate(f.startDate)} ${fmtTime(f.startTime)}`],
              ['Trip end', `${fmtDate(f.endDate)} ${fmtTime(f.endTime)}`],
              ['Emergency reference', f.emergencyContact || 'Direct Contact'],
              ['Booked at', fmtDateTime(b.createdAt)],
            ]} />
            <Text style={text.h3}>Emergency Directory ({contacts.length})</Text>
            <Input value={q} onChangeText={setQ} placeholder="Search contacts by name or number" autoCorrect={false} style={{ marginVertical: 8 }} />
            {items.length ? items.map((c, i) => (
              <View key={i} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <Text style={{ fontWeight: '600', fontSize: 14 }}>{contactName(c)}</Text>
                {(c.phoneNumbers || []).map((p, j) => <Text key={j} style={text.muted} selectable>{p.number}</Text>)}
              </View>
            )) : (
              <Text style={[text.muted, { paddingVertical: 8 }]}>
                {contacts.length ? 'No matching contacts.' : 'No contacts uploaded with this booking.'}
              </Text>
            )}
            <View style={{ marginTop: 20, alignItems: 'flex-start' }}>
              <Button variant="danger" title="Delete booking" onPress={() => onDelete(b)} />
            </View>
          </ScrollView>
        </SafeAreaView>
      ) : null}
    </Modal>
  );
}
