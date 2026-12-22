import React from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';
import { colors, radius } from './theme';

type Variant = 'default' | 'primary' | 'danger' | 'ghostDanger';

export function Button({ title, onPress, variant = 'default', small, disabled, loading, style }: {
  title: string; onPress: () => void; variant?: Variant; small?: boolean;
  disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const v = buttonColors[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.btn, small && s.btnSmall,
        { backgroundColor: v.bg, borderColor: v.border },
        (disabled || loading) && { opacity: 0.5 }, pressed && { opacity: 0.8 }, style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={v.fg} /> : null}
      <Text style={[s.btnText, small && { fontSize: 13 }, { color: v.fg }]}>{title}</Text>
    </Pressable>
  );
}
const buttonColors: Record<Variant, { bg: string; border: string; fg: string }> = {
  default: { bg: colors.card, border: colors.border, fg: colors.text },
  primary: { bg: colors.primary, border: colors.primary, fg: '#fff' },
  danger: { bg: colors.red, border: colors.red, fg: '#fff' },
  ghostDanger: { bg: colors.card, border: colors.redBorder, fg: colors.red },
};

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

export function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor={colors.muted} {...props} style={[s.input, props.style]} />;
}

export function Notice({ children, tone = 'amber' }: { children: React.ReactNode; tone?: 'amber' | 'red' }) {
  const t = tone === 'red' ? { bg: colors.redBg, fg: colors.red } : { bg: colors.amberBg, fg: colors.amber };
  return (
    <View style={[s.notice, { backgroundColor: t.bg }]}>
      <Text style={{ color: t.fg, fontSize: 14 }}>{children}</Text>
    </View>
  );
}

export function Badge({ text, tone }: { text: string; tone: 'hub' | 'due' | 'overdue' | 'done' | 'off' }) {
  const t = {
    hub: { bg: colors.hubBg, fg: colors.hubText },
    due: { bg: colors.amberBg, fg: colors.amber },
    overdue: { bg: colors.redBg, fg: colors.red },
    done: { bg: colors.greenBg, fg: colors.green },
    off: { bg: colors.border, fg: colors.muted },
  }[tone];
  return (
    <View style={[s.badge, { backgroundColor: t.bg }]}>
      <Text style={{ color: t.fg, fontSize: tone === 'hub' ? 11 : 12, fontWeight: '700', textTransform: tone === 'hub' ? 'uppercase' : 'none' }}>
        {text}
      </Text>
    </View>
  );
}

export function Chip({ title, active, onPress }: { title: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: active ? '#fff' : colors.text }}>{title}</Text>
    </Pressable>
  );
}

export function Empty({ text }: { text: string }) {
  return <Card><Text style={s.empty}>{text}</Text></Card>;
}

export function KeyValues({ rows }: { rows: [string, string | undefined | null][] }) {
  return (
    <View style={s.kv}>
      {rows.map(([k, v]) => (
        <View key={k} style={s.kvRow}>
          <Text style={s.kvKey}>{k}</Text>
          <Text style={s.kvVal} selectable>{v || '—'}</Text>
        </View>
      ))}
    </View>
  );
}

export const text = StyleSheet.create({
  h2: { fontSize: 22, fontWeight: '800', color: colors.text },
  h3: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { color: colors.muted, fontSize: 14 },
  muted: { color: colors.muted, fontSize: 13 },
  bold: { fontWeight: '700', color: colors.text, fontSize: 14 },
});

const s = StyleSheet.create({
  btn: {
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.md, borderWidth: 1, paddingVertical: 10, paddingHorizontal: 14,
  },
  btnSmall: { paddingVertical: 6, paddingHorizontal: 10 },
  btnText: { fontSize: 14, fontWeight: '600' },
  card: {
    backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.lg, padding: 16, marginBottom: 12,
  },
  label: { fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 4 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: '#fff',
    color: colors.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15,
  },
  notice: { borderRadius: radius.md, padding: 12, marginBottom: 12 },
  badge: { borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  chip: {
    borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  empty: { textAlign: 'center', color: colors.muted, paddingVertical: 24 },
  kv: { backgroundColor: colors.bg, borderRadius: radius.lg, padding: 16, marginVertical: 12, gap: 10 },
  kvRow: { gap: 2 },
  kvKey: { color: colors.muted, fontSize: 12 },
  kvVal: { color: colors.text, fontWeight: '600', fontSize: 15 },
});
