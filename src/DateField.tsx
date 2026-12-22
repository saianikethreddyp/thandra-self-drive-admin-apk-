import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { colors, radius } from './theme';
import { Label } from './ui';
import { fmtDate } from './utils';

/** A labelled date picker: native dialog on Android, inline compact picker on iOS. */
export function DateField({ label, value, onChange, clearable }: {
  label: string; value: Date | null; onChange: (d: Date | null) => void; clearable?: boolean;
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
      <Label>{label}</Label>
      <Pressable
        onPress={show}
        style={{
          borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: '#fff',
          paddingHorizontal: 12, paddingVertical: 11, flexDirection: 'row', justifyContent: 'space-between',
        }}
      >
        <Text style={{ color: value ? colors.text : colors.muted, fontSize: 15 }}>{value ? fmtDate(value) : 'Any date'}</Text>
        {clearable && value ? (
          <Text onPress={() => onChange(null)} style={{ color: colors.muted, fontSize: 15 }}>✕</Text>
        ) : null}
      </Pressable>
      {Platform.OS === 'ios' && open ? (
        <DateTimePicker
          value={value || new Date()} mode="date" display="inline"
          onChange={(_, d) => { if (d) onChange(d); }}
        />
      ) : null}
    </View>
  );
}
