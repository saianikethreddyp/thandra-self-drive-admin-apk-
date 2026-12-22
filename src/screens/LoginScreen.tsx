import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tryUnlock } from '../pin';
import { colors, font, radius, space } from '../theme';
import { Button, Input, Label, Notice, Text } from '../ui';

export function LoginScreen({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!pin.trim() || busy) return;
    setError(''); setBusy(true);
    const res = await tryUnlock(pin);
    setBusy(false); setPin('');
    if (res.ok) onUnlock(); else setError(res.error || 'Could not unlock.');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.xl }}>
        <View style={{ width: '100%', maxWidth: 400, alignSelf: 'center' }}>
          <Text v="title">Thandra Admin</Text>
          <Text v="secondary" style={{ marginBottom: space.xl }}>Self Drive Cars</Text>
          <View style={{
            backgroundColor: colors.surface, borderColor: colors.hairline, borderWidth: 1,
            borderRadius: radius.card, padding: space.xl,
          }}>
            {error ? <Notice tone="red">{error}</Notice> : null}
            <Label>Admin PIN</Label>
            <Input
              value={pin} onChangeText={setPin} secureTextEntry keyboardType="number-pad"
              autoComplete="off" autoCorrect={false} onSubmitEditing={submit} icon="lock"
              style={{ fontFamily: font.mono, fontSize: 18, letterSpacing: 4 }}
            />
            <Button title="Unlock" variant="primary" onPress={submit} loading={busy} style={{ marginTop: space.lg }} />
          </View>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
