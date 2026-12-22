import React, { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { colors, radius, space } from './theme';
import { Icon, Label, Text } from './ui';
import { fmtDate } from './utils';

/** A date picker: native dialog on Android, inline calendar on iOS. `inline` drops the label above and shows it inside. */
export function DateField({ label, value, onChange, inline, clearable }: {
  label: string; value: Date | null; onChange: (d: Date | null) => void; inline?: boolean; clearable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const show = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: value || new Date(), mode: 'date',
        onChange: (e, d) => { if (e.type === 'set' && d) onChange(d); },
      });
    } else setOpen((o) => !o);
  };
  return (
    <View>
      {inline ? null : <Label>{label}</Label>}
      <Pressable
        onPress={show}
        accessibilityRole="button"
        style={{
          minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm,
          borderWidth: 1, borderColor: colors.control, borderRadius: radius.control,
          backgroundColor: colors.surface, paddingHorizontal: space.md,
        }}
      >
        <Icon name="calendar" size={16} color={colors.textMuted} />
        <Text style={{ flex: 1, color: value ? colors.text : colors.textMuted }}>
          {value ? fmtDate(value) : inline ? label : 'Select a date'}
        </Text>
        {clearable && value ? (
          <Pressable onPress={() => onChange(null)} hitSlop={12} accessibilityLabel={`Clear ${label}`}>
            <Icon name="x" size={16} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </Pressable>
      {Platform.OS === 'ios' && open ? (
        <DateTimePicker value={value || new Date()} mode="date" display="inline" onChange={(_, d) => { if (d) onChange(d); }} />
      ) : null}
    </View>
  );
}
