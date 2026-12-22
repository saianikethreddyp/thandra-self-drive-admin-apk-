import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold } from '@expo-google-fonts/dm-sans';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { deleteDoc, doc } from 'firebase/firestore';
import { db } from './src/firebase';
import { useAdminData } from './src/useAdminData';
import { colors, font, radius, space } from './src/theme';
import { SIDEBAR_WIDTH, useLayout } from './src/layout';
import { Button, Icon, IconButton, Notice, Text, type IconName } from './src/ui';
import { dueDate, errMsg } from './src/utils';
import type { Booking } from './src/types';
import { LoginScreen } from './src/screens/LoginScreen';
import { BookingsScreen, confirmDeleteBooking } from './src/screens/BookingsScreen';
import { BookingDetail } from './src/screens/BookingDetail';
import { AdsScreen } from './src/screens/AdsScreen';
import { DeletionsScreen } from './src/screens/DeletionsScreen';

type Page = 'bookings' | 'ads' | 'deletions';

export default function App() {
  return <SafeAreaProvider><Root /></SafeAreaProvider>;
}

function Root() {
  const { wide, short, width } = useLayout();
  const stacked = width < 460; // icon above label on phones; side by side from larger phones up
  const [fontsLoaded, fontError] = useFonts({ DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, JetBrainsMono_500Medium });
  // The panel is unlocked in memory only, so it locks again whenever the app is closed.
  const [unlocked, setUnlocked] = useState(false);
  const [page, setPage] = useState<Page>('bookings');
  const [openId, setOpenId] = useState<string | null>(null);
  const { bookings, ads, requests, error } = useAdminData(unlocked);

  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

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
  const tabs: { key: Page; label: string; icon: IconName; count: number; alert?: boolean }[] = [
    { key: 'bookings', label: 'Bookings', icon: 'clipboard', count: bookings.length },
    { key: 'ads', label: 'Ads', icon: 'image', count: ads.length },
    { key: 'deletions', label: 'Deletions', icon: 'user-x', count: pending.length, alert: anyOverdue },
  ];

  const content = (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {error ? (
        <View style={{ paddingHorizontal: space.lg, paddingTop: space.md }}>
          <Notice tone="red">
            {error?.code === 'permission-denied'
              ? 'Firestore refused access (permission-denied). Your Firestore rules block this data without a Firebase login.'
              : 'Could not load data: ' + errMsg(error)}
          </Notice>
        </View>
      ) : null}
      {page === 'bookings' && (
        <BookingsScreen bookings={bookings} openId={openId} onOpen={setOpenId} onDelete={deleteBooking} onClose={() => setOpenId(null)} />
      )}
      {page === 'ads' && <AdsScreen ads={ads} />}
      {page === 'deletions' && (
        <DeletionsScreen
          requests={requests} bookings={bookings} onOpenBooking={setOpenId}
          onBookingsDeleted={(ids) => { if (openId && ids.includes(openId)) setOpenId(null); }}
        />
      )}
    </View>
  );

  // On wide screens the bookings page shows details beside the list, so the sheet is only for other pages.
  const sheet = (
    <BookingDetail
      booking={bookings.find((b) => b.id === openId) || null}
      visible={!!openId && !(wide && page === 'bookings')}
      onClose={() => setOpenId(null)} onDelete={deleteBooking}
    />
  );

  return (
    <>
      <StatusBar style="dark" />
      {!unlocked ? (
        <LoginScreen onUnlock={() => setUnlocked(true)} />
      ) : wide ? (
        <SafeAreaView style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
          <View style={styles.sidebar}>
            <View style={{ paddingHorizontal: space.sm, paddingBottom: space.xl }}>
              <Text v="heading">Thandra</Text>
              <Text v="caption">Admin · Self Drive Cars</Text>
            </View>
            {tabs.map((t) => {
              const active = page === t.key;
              return (
                <Pressable key={t.key} onPress={() => setPage(t.key)} accessibilityRole="tab" accessibilityState={{ selected: active }}
                  style={({ pressed }) => [styles.navRow, (active || pressed) && { backgroundColor: colors.raised }]}>
                  <View style={[styles.navBar, active && { backgroundColor: colors.accent }]} />
                  <Icon name={t.icon} size={18} color={active ? colors.text : colors.textMuted} />
                  <Text v="label" style={{ flex: 1, color: active ? colors.text : colors.textSecondary }}>{t.label}</Text>
                  <Text v="caption" style={{ fontFamily: font.mono, fontSize: 12, color: t.alert ? colors.danger : colors.textMuted }}>{t.count}</Text>
                </Pressable>
              );
            })}
            <View style={{ flex: 1 }} />
            <Button small icon="lock" title="Lock" onPress={lock} />
          </View>
          <View style={{ flex: 1 }}>{content}</View>
          {sheet}
        </SafeAreaView>
      ) : (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
          {short ? null : (
            <View style={styles.header}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
                <Text v="heading">Thandra</Text>
                <Text v="caption">Admin</Text>
              </View>
              <IconButton name="lock" label="Lock" onPress={lock} />
            </View>
          )}
          {content}
          <View style={styles.tabBar}>
            {tabs.map((t) => {
              const active = page === t.key;
              return (
                <Pressable key={t.key} onPress={() => setPage(t.key)} accessibilityRole="tab" accessibilityState={{ selected: active }} style={styles.tab}>
                  <View style={[styles.pill, stacked && !short && styles.pillStacked, active && { backgroundColor: colors.raised }]}>
                    <Icon name={t.icon} size={20} color={active ? colors.accent : colors.textMuted} />
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.xs }}>
                      <Text v="caption" numberOfLines={1} style={{ fontFamily: font.medium, color: active ? colors.text : colors.textMuted }}>{t.label}</Text>
                      <Text v="caption" style={{ fontFamily: font.mono, fontSize: 11, color: t.alert ? colors.danger : colors.textMuted }}>{t.count}</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
            {short ? (
              <Pressable onPress={lock} accessibilityRole="button" accessibilityLabel="Lock" style={styles.tab}>
                <View style={styles.pill}><Icon name="lock" size={20} color={colors.textMuted} /><Text v="caption">Lock</Text></View>
              </Pressable>
            ) : null}
          </View>
          {sheet}
        </SafeAreaView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingLeft: space.lg, paddingRight: space.sm, minHeight: 56,
    backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.hairline,
  },
  tabBar: { flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.hairline, padding: space.sm, gap: space.xs },
  tab: { flex: 1, alignItems: 'stretch', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, minHeight: 40, paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.pill },
  pillStacked: { flexDirection: 'column', gap: 2, borderRadius: radius.control, alignSelf: 'stretch', paddingHorizontal: space.xs },
  sidebar: {
    width: SIDEBAR_WIDTH, backgroundColor: colors.surface, borderRightWidth: 1, borderRightColor: colors.hairline,
    padding: space.lg, gap: space.xs,
  },
  navRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, height: 40, paddingHorizontal: space.md, borderRadius: radius.control, overflow: 'hidden' },
  navBar: { position: 'absolute', left: 0, top: 10, bottom: 10, width: 2, borderRadius: 1 },
});
