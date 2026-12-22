import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tryUnlock } from '../pin';
import { colors, radius } from '../theme';
import { Button, Input, Label, Notice, text } from '../ui';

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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
        <View style={{
          backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radius.xl,
          padding: 28, width: '100%', maxWidth: 380, alignSelf: 'center',
        }}>
          <Text style={text.h2}>Thandra Admin</Text>
          <Text style={[text.sub, { marginBottom: 18 }]}>Enter the admin PIN to continue.</Text>
          {error ? <Notice tone="red">{error}</Notice> : null}
          <Label>Admin PIN</Label>
          <Input
            value={pin} onChangeText={setPin} secureTextEntry keyboardType="number-pad"
            autoComplete="off" autoCorrect={false} onSubmitEditing={submit} style={{ marginBottom: 14 }}
          />
          <Button title="Unlock" variant="primary" onPress={submit} loading={busy} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
