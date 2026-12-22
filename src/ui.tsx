import React from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text as RNText, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, font, radius, space, type, type TypeName } from './theme';

export type IconName = React.ComponentProps<typeof Feather>['name'];

/** Text with the app's type styles. Pick one with `v`. */
export function Text({ v = 'body', style, ...p }: TextProps & { v?: TypeName }) {
  return <RNText maxFontSizeMultiplier={1.4} {...p} style={[type[v], style]} />;
}

export function Icon({ name, size = 18, color = colors.textSecondary }: { name: IconName; size?: number; color?: string }) {
  return <Feather name={name} size={size} color={color} />;
}

type Variant = 'primary' | 'secondary' | 'danger' | 'ghostDanger';
const buttonColors: Record<Variant, { bg: string; border: string; fg: string }> = {
  primary: { bg: colors.ink, border: colors.ink, fg: colors.onInk },
  secondary: { bg: colors.surface, border: colors.control, fg: colors.text },
  danger: { bg: colors.dangerFill, border: colors.dangerFill, fg: '#fff' },
  ghostDanger: { bg: colors.dangerTint, border: colors.dangerBorder, fg: colors.danger },
};

export function Button({ title, onPress, variant = 'secondary', small, disabled, loading, icon, style }: {
  title: string; onPress: () => void; variant?: Variant; small?: boolean;
  disabled?: boolean; loading?: boolean; icon?: IconName; style?: StyleProp<ViewStyle>;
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
        (disabled || loading) && { opacity: 0.5 },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={v.fg} /> : icon ? <Icon name={icon} size={small ? 16 : 18} color={v.fg} /> : null}
      <Text v="button" style={[{ color: v.fg, flexShrink: 1, textAlign: 'center' }, small && { fontSize: 14 }]}>{title}</Text>
    </Pressable>
  );
}

/** A 44pt tap target with a line icon. */
export function IconButton({ name, onPress, label, color = colors.textSecondary }: {
  name: IconName; onPress: () => void; label: string; color?: string;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => [s.iconBtn, pressed && { backgroundColor: colors.raised }]}>
      <Icon name={name} color={color} />
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text v="caption" style={{ fontFamily: font.medium, marginBottom: space.xs }}>{children}</Text>;
}

export function Input({ icon, style, ...props }: TextInputProps & { icon?: IconName }) {
  return (
    <View style={s.inputWrap}>
      {icon ? <Icon name={icon} size={16} color={colors.textMuted} /> : null}
      <TextInput maxFontSizeMultiplier={1.4} placeholderTextColor={colors.placeholder} {...props} style={[s.input, style]} />
    </View>
  );
}

export function Notice({ children, tone = 'amber' }: { children: React.ReactNode; tone?: 'amber' | 'red' }) {
  const t = tone === 'red'
    ? { bg: colors.dangerTint, fg: colors.danger, border: colors.dangerBorder }
    : { bg: colors.amberTint, fg: colors.amber, border: colors.hairline };
  return (
    <View style={[s.notice, { backgroundColor: t.bg, borderColor: t.border }]}>
      <Icon name="alert-circle" size={16} color={t.fg} />
      <Text v="secondary" style={{ color: t.fg, flex: 1 }}>{children}</Text>
    </View>
  );
}

export function Chip({ title, active, onPress }: { title: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: colors.ink, borderColor: colors.ink }]}>
      <Text v="secondary" style={{ fontFamily: font.medium, color: active ? colors.onInk : colors.textSecondary }}>{title}</Text>
    </Pressable>
  );
}

/** Three-way switch with a quiet count on each segment. */
export function Segmented<T extends string>({ options, value, onChange }: {
  options: { key: T; label: string; count: number }[]; value: T; onChange: (k: T) => void;
}) {
  return (
    <View style={s.segmented}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} style={[s.segment, active && s.segmentActive]}>
            <Text v="secondary" style={{ fontFamily: font.medium, color: active ? colors.text : colors.textMuted }}>{o.label}</Text>
            <Text v="caption" style={{ fontFamily: font.mono, color: colors.textMuted }}>{o.count}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The car plate drawn as a plate. It is the one bright object on a booking. */
export function Plate({ value }: { value?: string }) {
  if (!value) return null;
  return (
    <View style={s.plate}>
      <Text v="mono" style={{ fontSize: 14, letterSpacing: 1.5, color: colors.plateInk }}>{value.toUpperCase()}</Text>
    </View>
  );
}

/** A small status dot followed by quiet text. */
export function Status({ text, tone }: { text: string; tone: 'due' | 'overdue' | 'done' | 'off' }) {
  const c = { due: colors.amber, overdue: colors.danger, done: colors.success, off: colors.textMuted }[tone];
  const fg = tone === 'overdue' ? colors.danger : tone === 'due' ? colors.amber : colors.textSecondary;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
      <Text v="secondary" style={{ color: fg, fontFamily: font.medium }}>{text}</Text>
    </View>
  );
}

export function Empty({ text: message }: { text: string }) {
  return <Text v="secondary" style={{ textAlign: 'center', paddingVertical: space.xxl * 1.5 }}>{message}</Text>;
}

/** A titled group of label / value rows on one surface. */
export function FieldGroup({ title, rows }: { title: string; rows: [string, string | undefined | null, boolean?][] }) {
  return (
    <View style={{ marginTop: space.xl }}>
      <Text v="caption" style={{ fontFamily: font.medium, marginBottom: space.sm }}>{title}</Text>
      <View style={s.group}>
        {rows.map(([k, v, mono], i) => (
          <View key={k} style={[s.field, i > 0 && { borderTopWidth: 1, borderTopColor: colors.hairline }]}>
            <Text v="caption">{k}</Text>
            <Text v={mono ? 'mono' : 'body'} selectable>{v || '—'}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  btn: {
    flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center',
    minHeight: 48, borderRadius: radius.control, borderWidth: 1, paddingHorizontal: space.lg,
  },
  btnSmall: { minHeight: 36, paddingHorizontal: space.md },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  card: {
    backgroundColor: colors.surface, borderColor: colors.hairline, borderWidth: 1,
    borderRadius: radius.card, padding: space.lg, marginBottom: space.md,
  },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 48,
    borderWidth: 1, borderColor: colors.control, borderRadius: radius.control,
    backgroundColor: colors.surface, paddingHorizontal: space.md,
  },
  input: { flex: 1, ...type.body, paddingVertical: space.md },
  notice: {
    flexDirection: 'row', gap: space.sm, alignItems: 'flex-start',
    borderRadius: radius.control, borderWidth: 1, padding: space.md, marginBottom: space.lg,
  },
  chip: {
    height: 36, justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1,
    borderColor: colors.control, backgroundColor: colors.surface, paddingHorizontal: space.lg,
  },
  segmented: { flexDirection: 'row', backgroundColor: colors.raised, borderRadius: radius.control, padding: space.xs },
  segment: {
    flex: 1, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center',
    height: 36, borderRadius: radius.control - space.xs,
  },
  segmentActive: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hairline },
  plate: {
    alignSelf: 'flex-start', backgroundColor: colors.plate, borderWidth: 2, borderColor: colors.plateInk,
    borderRadius: radius.sm, paddingHorizontal: space.md, paddingVertical: 2,
  },
  group: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hairline, borderRadius: radius.control + space.xs, overflow: 'hidden' },
  field: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: 2 },
});
