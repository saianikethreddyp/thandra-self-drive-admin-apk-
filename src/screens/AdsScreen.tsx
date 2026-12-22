import React, { useState } from 'react';
import { Alert, Image, Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { imgbbApiKey } from '../../config';
import { DateField } from '../DateField';
import { confirmAction } from '../dialogs';
import { db } from '../firebase';
import { colors, radius } from '../theme';
import type { Ad } from '../types';
import { Button, Card, Empty, Input, Label, Notice, text } from '../ui';
import { errMsg, fmtDate } from '../utils';

const DROP_TEXT = 'Select ad image · recommended 16:9 or 1:1';

export function AdsScreen({ ads }: { ads: Ad[] }) {
  const [image, setImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [url, setUrl] = useState('');
  const [unlimited, setUnlimited] = useState(true);
  const [start, setStart] = useState<Date | null>(new Date());
  const [end, setEnd] = useState<Date | null>(() => { const d = new Date(); d.setDate(d.getDate() + 1); return d; });
  const [uploading, setUploading] = useState(false);

  const pick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, base64: true });
    if (!res.canceled) setImage(res.assets[0]);
  };

  const upload = async () => {
    if (!imgbbApiKey) return Alert.alert('Set imgbbApiKey in config.ts first.');
    if (!image?.base64) return Alert.alert('Please select an image.');
    let s: Date | null = null, e: Date | null = null;
    if (!unlimited) {
      if (!start || !end) return Alert.alert('Choose a start and end date.');
      s = new Date(start); s.setHours(0, 0, 0, 0);
      e = new Date(end); e.setHours(23, 59, 59, 0);
      if (s >= e) return Alert.alert('End date must be after start date.');
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('image', image.base64);
      const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(imgbbApiKey)}`, { method: 'POST', body: form });
      const result = await res.json();
      if (!result.success) throw new Error('ImgBB upload failed: ' + (result.error?.message || res.status));
      await addDoc(collection(db, 'ads'), {
        imageUrl: result.data.url,
        targetUrl: url.trim(),
        isUnlimited: unlimited,
        isActive: true,
        startTime: unlimited ? null : s!.toISOString(),
        endTime: unlimited ? null : e!.toISOString(),
        createdAt: new Date().toISOString(),
        storagePath: result.data.delete_url,
      });
      setImage(null); setUrl('');
      Alert.alert('Ad uploaded successfully.');
    } catch (err) {
      Alert.alert('Upload failed', errMsg(err));
    } finally {
      setUploading(false);
    }
  };

  const toggle = async (ad: Ad) => {
    try { await updateDoc(doc(db, 'ads', ad.id), { isActive: !ad.isActive }); }
    catch (err) { Alert.alert('Failed to update ad status', errMsg(err)); }
  };
  const remove = async (ad: Ad) => {
    if (!(await confirmAction('Delete ad?', 'It will stop showing in the app.'))) return;
    try { await deleteDoc(doc(db, 'ads', ad.id)); }
    catch (err) { Alert.alert('Failed to delete ad', errMsg(err)); }
  };

  const sorted = [...ads].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Text style={text.h2}>Ads</Text>
      <Text style={[text.sub, { marginBottom: 14 }]}>Ads shown to customers in the app before booking.</Text>
      {!imgbbApiKey ? (
        <Notice>No ImgBB API key is set, so new ads can't be uploaded. Get a free key at https://api.imgbb.com/ and put it in imgbbApiKey in config.ts, then rebuild.</Notice>
      ) : null}

      <Card>
        <Text style={[text.h3, { marginBottom: 12 }]}>Create new ad</Text>
        <Pressable onPress={pick} style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, borderRadius: radius.lg, padding: 18, alignItems: 'center' }}>
          {image ? <Image source={{ uri: image.uri }} style={{ width: '100%', height: 160, borderRadius: radius.md, marginBottom: 8 }} resizeMode="contain" /> : null}
          <Text style={{ color: colors.primary, fontWeight: '600', textAlign: 'center' }}>
            {image ? `${image.fileName || 'Selected image'} · tap to change` : DROP_TEXT}
          </Text>
        </Pressable>

        <View style={{ marginTop: 14 }}>
          <Label>Target URL (optional)</Label>
          <Input value={url} onChangeText={setUrl} placeholder="https://..." autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 14 }}>
          <Text style={{ fontSize: 14, color: colors.text, flex: 1 }}>Unlimited time (always active)</Text>
          <Switch value={unlimited} onValueChange={setUnlimited} trackColor={{ true: colors.primary }} />
        </View>
        {!unlimited ? (
          <View style={{ gap: 12, marginBottom: 14 }}>
            <DateField label="Start date" value={start} onChange={setStart} />
            <DateField label="End date" value={end} onChange={setEnd} />
          </View>
        ) : null}
        <Button variant="primary" title={uploading ? 'Uploading…' : 'Upload ad'} onPress={upload} loading={uploading} />
      </Card>

      <Text style={[text.h3, { marginVertical: 8 }]}>Manage ads</Text>
      {sorted.length === 0 ? <Empty text="No ads configured." /> : sorted.map((ad) => (
        <Card key={ad.id}>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Image source={{ uri: ad.imageUrl }} style={{ width: 96, height: 64, borderRadius: radius.md, backgroundColor: colors.border }} resizeMode="cover" />
            <View style={{ flex: 1 }}>
              {ad.targetUrl
                ? <Text style={{ color: colors.primary, fontSize: 13 }} numberOfLines={2} onPress={() => Linking.openURL(ad.targetUrl!).catch(() => {})}>{ad.targetUrl}</Text>
                : <Text style={text.muted}>No link</Text>}
              <Text style={text.muted}>{ad.isUnlimited ? 'Unlimited time' : `${fmtDate(ad.startTime)} – ${fmtDate(ad.endTime)}`}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Button small title={ad.isActive ? '● Active' : '○ Disabled'} onPress={() => toggle(ad)} />
            <Button small variant="ghostDanger" title="Delete" onPress={() => remove(ad)} />
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
