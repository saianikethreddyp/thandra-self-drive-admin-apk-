import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { DateField } from '../DateField';
import { confirmAction } from '../dialogs';
import type { Booking } from '../types';
import { Badge, Button, Card, Chip, Empty, Input, Label, text } from '../ui';
import { DEFAULT_HUBS, fmtDate, fmtTime, normalizePhone, toDate, ymd } from '../utils';

export function BookingsScreen({ bookings, onOpen, onDelete }: {
  bookings: Booking[]; onOpen: (id: string) => void; onDelete: (b: Booking) => void;
}) {
  const [hub, setHub] = useState('All');
  const [search, setSearch] = useState('');
  const [date, setDate] = useState<Date | null>(null);

  const hubs = useMemo(
    () => [...new Set([...DEFAULT_HUBS, ...bookings.map((b) => b.branch).filter(Boolean) as string[]])], [bookings]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = normalizePhone(q);
    return bookings.filter((b) => {
      const f = b.form || {};
      if (hub !== 'All' && b.branch !== hub) return false;
      if (date) { const d = toDate(f.startDate); if (!d || ymd(d) !== ymd(date)) return false; }
      if (!q) return true;
      return String(f.carPlate || '').toLowerCase().includes(q)
        || String(f.fullName || '').toLowerCase().includes(q)
        || (!!qDigits && normalizePhone(f.phone).includes(qDigits));
    });
  }, [bookings, hub, search, date]);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <Text style={text.h2}>Bookings</Text>
        <Text style={[text.sub, { marginBottom: 12 }]}>{rows.length} of {bookings.length} bookings</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
          {['All', ...hubs].map((h) => <Chip key={h} title={h} active={hub === h} onPress={() => setHub(h)} />)}
        </ScrollView>
        <Label>Search</Label>
        <Input value={search} onChangeText={setSearch} placeholder="Car plate, phone or name" autoCorrect={false} autoCapitalize="none" />
        <View style={{ marginTop: 10 }}>
          <DateField label="Trip start date" value={date} onChange={setDate} clearable />
        </View>
        <View style={{ alignItems: 'flex-start', marginVertical: 10 }}>
          <Button small title="Clear filters" onPress={() => { setHub('All'); setSearch(''); setDate(null); }} />
        </View>
      </View>
      <FlatList
        data={rows}
        keyExtractor={(b) => b.id}
        contentContainerStyle={{ padding: 16, paddingTop: 4 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Empty text="No bookings found." />}
        renderItem={({ item: b }) => {
          const f = b.form || {};
          return (
            <Pressable onPress={() => onOpen(b.id)}>
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={text.bold}>{f.fullName || '—'}</Text>
                    <Text style={text.muted}>{f.phone || ''}</Text>
                  </View>
                  {b.branch ? <Badge tone="hub" text={b.branch} /> : null}
                </View>
                <View style={{ marginTop: 10 }}>
                  <Text style={{ fontWeight: '600', fontSize: 14 }}>{f.carName || '—'} <Text style={text.muted}>{f.carPlate || ''}</Text></Text>
                  <Text style={{ fontSize: 14, marginTop: 4 }}>{fmtDate(f.startDate)} {fmtTime(f.startTime)}</Text>
                  <Text style={text.muted}>to {fmtDate(f.endDate)} {fmtTime(f.endTime)}</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                  <Text style={text.muted}>Booked {fmtDate(b.createdAt)}</Text>
                  <Button small variant="ghostDanger" title="Delete" onPress={() => onDelete(b)} />
                </View>
              </Card>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

export async function confirmDeleteBooking(b: Booking) {
  return confirmAction(
    'Delete booking?',
    `Permanently delete the booking for ${b.form?.fullName || 'this customer'} (${b.form?.carPlate || 'no plate'})?\n\nThis cannot be undone.`,
  );
}
