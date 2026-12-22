import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { DateField } from '../DateField';
import { confirmAction } from '../dialogs';
import { useLayout } from '../layout';
import { colors, radius, space } from '../theme';
import type { Booking } from '../types';
import { Button, Chip, Empty, Icon, IconButton, Input, Plate, Text } from '../ui';
import { DEFAULT_HUBS, fmtDate, fmtTime, normalizePhone, toDate, ymd } from '../utils';
import { BookingDetailBody } from './BookingDetail';

type Item = Booking | { id: '__spacer' };

export function BookingsScreen({ bookings, openId, onOpen, onDelete, onClose }: {
  bookings: Booking[]; openId: string | null; onOpen: (id: string) => void;
  onDelete: (b: Booking) => void; onClose: () => void;
}) {
  const { wide, tablet, width, pad } = useLayout();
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

  const filtered = hub !== 'All' || !!search || !!date;
  const selected = wide ? bookings.find((b) => b.id === openId) : undefined;

  // Pane width in split view; the list is two columns on tablets only when it has the whole screen.
  const listWidth = wide ? Math.min(480, Math.max(380, width * 0.36)) : width;
  const columns = !wide && tablet ? 2 : 1;
  const data: Item[] = columns === 2 && rows.length % 2 ? [...rows, { id: '__spacer' }] : rows;

  const header = (
    <View style={{ gap: space.md, paddingBottom: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md }}>
        <Text v="title">Bookings</Text>
        <Text v="caption">{rows.length} of {bookings.length}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {['All', ...hubs].map((h) => <Chip key={h} title={h} active={hub === h} onPress={() => setHub(h)} />)}
      </ScrollView>
      <Input value={search} onChangeText={setSearch} placeholder="Search plate, phone or name" icon="search"
        autoCorrect={false} autoCapitalize="none" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1 }}><DateField inline label="Trip start date" value={date} onChange={setDate} clearable /></View>
        {filtered ? <Button small title="Clear" onPress={() => { setHub('All'); setSearch(''); setDate(null); }} /> : null}
      </View>
    </View>
  );

  const list = (
    <FlatList
      key={columns}
      numColumns={columns}
      data={data}
      keyExtractor={(b) => b.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      contentContainerStyle={{ padding: pad, paddingBottom: space.xl, gap: space.md }}
      columnWrapperStyle={columns === 2 ? { gap: space.md } : undefined}
      ListEmptyComponent={<Empty text="No bookings found" />}
      renderItem={({ item }) => {
        if (item.id === '__spacer') return <View style={{ flex: 1 }} />;
        const b = item as Booking;
        const f = b.form || {};
        const active = wide && b.id === openId;
        return (
          <Pressable onPress={() => onOpen(b.id)}
            style={({ pressed }) => ({
              flex: 1, backgroundColor: active || pressed ? colors.raised : colors.surface, borderRadius: radius.card,
              borderWidth: 1, borderColor: active ? colors.accent : colors.hairline, padding: space.lg, gap: space.md,
            })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Plate value={f.carPlate} />
              <Text v="caption" numberOfLines={1} style={{ flex: 1, textAlign: 'right' }}>{b.branch || ''}</Text>
              <IconButton name="trash-2" label="Delete booking" color={colors.textMuted} onPress={() => onDelete(b)} />
            </View>
            <View style={{ gap: 2 }}>
              <Text v="heading" numberOfLines={1}>{f.fullName || '—'}</Text>
              <Text v="secondary" numberOfLines={1}>{[f.carName, f.phone].filter(Boolean).join(' · ') || '—'}</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, borderTopWidth: 1, borderTopColor: colors.hairline, paddingTop: space.md }}>
              <View style={{ flexGrow: 1, flexBasis: 128 }}>
                <Text v="caption">Start</Text>
                <Text v="mono" style={{ fontSize: 13 }}>{fmtDate(f.startDate)} {fmtTime(f.startTime)}</Text>
              </View>
              <View style={{ flexGrow: 1, flexBasis: 128 }}>
                <Text v="caption">End</Text>
                <Text v="mono" style={{ fontSize: 13 }}>{fmtDate(f.endDate)} {fmtTime(f.endTime)}</Text>
              </View>
            </View>
          </Pressable>
        );
      }}
    />
  );

  if (!wide) return list;
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ width: listWidth, borderRightWidth: 1, borderRightColor: colors.hairline }}>{list}</View>
      <View style={{ flex: 1 }}>
        {selected
          ? <BookingDetailBody key={selected.id} booking={selected} onDelete={onDelete} onClose={onClose} />
          : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
              <Icon name="clipboard" size={28} color={colors.textMuted} />
              <Text v="secondary">Select a booking to see its details</Text>
            </View>}
      </View>
    </View>
  );
}

export const confirmDeleteBooking = (b: Booking) => confirmAction(
  'Delete booking?',
  `Permanently delete the booking for ${b.form?.fullName || 'this customer'} (${b.form?.carPlate || 'no plate'})?\n\nThis cannot be undone.`,
);
