import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { deleteDoc, doc } from 'firebase/firestore';
import { db } from './src/firebase';
import { useAdminData } from './src/useAdminData';
import { colors } from './src/theme';
import { Notice } from './src/ui';
import { dueDate, errMsg } from './src/utils';
import type { Booking } from './src/types';
import { LoginScreen } from './src/screens/LoginScreen';
import { BookingsScreen, confirmDeleteBooking } from './src/screens/BookingsScreen';
import { BookingDetail } from './src/screens/BookingDetail';
import { AdsScreen } from './src/screens/AdsScreen';
import { DeletionsScreen } from './src/screens/DeletionsScreen';

type Page = 'bookings' | 'ads' | 'deletions';

export default function App() {
  // The panel is unlocked in memory only, so it locks again whenever the app is closed.
  const [unlocked, setUnlocked] = useState(false);
  const [page, setPage] = useState<Page>('bookings');
  const [openId, setOpenId] = useState<string | null>(null);
  const { bookings, ads, requests, error } = useAdminData(unlocked);

  const lock = () => { setUnlocked(false); setOpenId(null); };

  const deleteBooking = async (b: Booking) => {
    if (!(await confirmDeleteBooking(b))) return;
    try {
      await deleteDoc(doc(db, 'bookings', b.id));
      if (openId === b.id) setOpenId(null);
    } catch (e) { Alert.alert('Failed to delete booking', errMsg(e)); }
  };

  const pending = requests.filter((r) => (r.status || 'pending') === 'pending');
  const anyOverdue = pending.some((r) => dueDate(r.createdAt) < new Date());
  const tabs: { key: Page; label: string; count: number; alert?: boolean }[] = [
    { key: 'bookings', label: 'Bookings', count: bookings.length },
    { key: 'ads', label: 'Ads', count: ads.length },
    { key: 'deletions', label: 'Deletions', count: pending.length, alert: anyOverdue },
  ];

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {!unlocked ? (
        <LoginScreen onUnlock={() => setUnlocked(true)} />
      ) : (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <View style={styles.header}>
            <View>
              <Text style={{ fontWeight: '800', fontSize: 17, color: colors.text }}>Thandra Admin</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Self Drive Cars</Text>
            </View>
            <Pressable onPress={lock} style={styles.lock}><Text style={{ fontWeight: '600', color: colors.text }}>Lock</Text></Pressable>
          </View>

          {error ? (
            <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
              <Notice>
                {error?.code === 'permission-denied'
                  ? 'Firestore refused access (permission-denied). Your Firestore rules block this data without a Firebase login.'
                  : 'Could not load data: ' + errMsg(error)}
              </Notice>
            </View>
          ) : null}

          <View style={{ flex: 1 }}>
            {page === 'bookings' && <BookingsScreen bookings={bookings} onOpen={setOpenId} onDelete={deleteBooking} />}
            {page === 'ads' && <AdsScreen ads={ads} />}
            {page === 'deletions' && (
              <DeletionsScreen
                requests={requests} bookings={bookings} onOpenBooking={setOpenId}
                onBookingsDeleted={(ids) => { if (openId && ids.includes(openId)) setOpenId(null); }}
              />
            )}
          </View>

          <View style={styles.tabBar}>
            {tabs.map((t) => (
              <Pressable key={t.key} onPress={() => setPage(t.key)} style={[styles.tab, page === t.key && { backgroundColor: colors.primaryBg }]}>
                <Text style={{ fontWeight: '700', fontSize: 14, color: page === t.key ? colors.primary : colors.text }}>{t.label}</Text>
                <View style={[styles.count, t.alert && { backgroundColor: colors.red }]}>
                  <Text style={{ fontSize: 12, color: t.alert ? '#fff' : colors.text }}>{t.count}</Text>
                </View>
              </Pressable>
            ))}
          </View>

          <BookingDetail
            booking={bookings.find((b) => b.id === openId) || null}
            onClose={() => setOpenId(null)} onDelete={deleteBooking}
          />
        </SafeAreaView>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.card,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  lock: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  tabBar: { flexDirection: 'row', backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, padding: 6, gap: 4 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 8 },
  count: { backgroundColor: colors.border, borderRadius: 10, paddingHorizontal: 7 },
});
