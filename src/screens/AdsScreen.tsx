import React, { useState } from 'react';
import { Alert, Image, Linking, Pressable, ScrollView, Switch, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { imgbbApiKey } from '../../config';
import { DateField } from '../DateField';
import { confirmAction } from '../dialogs';
import { db } from '../firebase';
import { useLayout, CONTENT_MAX } from '../layout';
import { colors, radius, space } from '../theme';
import type { Ad } from '../types';
import { Button, Card, Empty, Icon, IconButton, Input, Label, Notice, Text } from '../ui';
import { errMsg, fmtDate } from '../utils';

export function AdsScreen({ ads }: { ads: Ad[] }) {
  const { wide, pad } = useLayout();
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
      Alert.alert('Ad uploaded');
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

  const header = (
    <>
      <Text v="title">Ads</Text>
      <Text v="secondary" style={{ marginBottom: space.lg }}>Shown to customers in the app before booking</Text>
      {!imgbbApiKey ? (
        <Notice>No ImgBB API key is set, so new ads can't be uploaded. Get a free key at api.imgbb.com and put it in imgbbApiKey in config.ts, then rebuild.</Notice>
      ) : null}
    </>
  );
  const form = (
    <Card style={{ gap: space.lg }}>
        <Text v="heading">New ad</Text>
        <Pressable onPress={pick} accessibilityRole="button" style={({ pressed }) => ({
          borderWidth: 1, borderStyle: 'dashed', borderColor: colors.control, borderRadius: radius.control,
          padding: space.lg, alignItems: 'center', gap: space.sm, backgroundColor: pressed ? colors.raised : colors.surface,
        })}>
          {image
            ? <Image source={{ uri: image.uri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: radius.sm }} resizeMode="cover" />
            : <Icon name="image" size={24} color={colors.textMuted} />}
          <Text v="label">{image ? 'Change image' : 'Select image'}</Text>
          {!image ? <Text v="caption">16:9 or 1:1 works best</Text> : null}
        </Pressable>

        <View>
          <Label>Link (optional)</Label>
          <Input value={url} onChangeText={setUrl} placeholder="https://" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Text v="label">Always active</Text>
            <Text v="caption">Turn off to set a date range</Text>
          </View>
          <Switch value={unlimited} onValueChange={setUnlimited} trackColor={{ true: colors.ink, false: colors.control }} />
        </View>
        {!unlimited ? (
          <View style={{ gap: space.md }}>
            <DateField label="Start date" value={start} onChange={setStart} />
            <DateField label="End date" value={end} onChange={setEnd} />
          </View>
        ) : null}
        <Button variant="primary" title={uploading ? 'Uploading' : 'Upload ad'} onPress={upload} loading={uploading} />
      </Card>
  );
  const manage = (
    <>
      <Text v="heading" style={{ marginTop: wide ? 0 : space.lg, marginBottom: space.md }}>Manage ads · {sorted.length}</Text>
      {sorted.length === 0 ? <Empty text="No ads yet" /> : sorted.map((ad) => (
        <Card key={ad.id} style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Image source={{ uri: ad.imageUrl }} style={{ width: 96, height: 64, borderRadius: radius.sm, backgroundColor: colors.raised }} resizeMode="cover" />
            <View style={{ flex: 1, gap: space.xs }}>
              {ad.targetUrl
                ? <Text v="secondary" style={{ color: colors.text, textDecorationLine: 'underline' }} numberOfLines={2}
                    onPress={() => Linking.openURL(ad.targetUrl!).catch(() => {})}>{ad.targetUrl}</Text>
                : <Text v="secondary">No link</Text>}
              <Text v="caption">{ad.isUnlimited ? 'Always active' : `${fmtDate(ad.startTime)} – ${fmtDate(ad.endTime)}`}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.hairline, paddingTop: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Switch value={!!ad.isActive} onValueChange={() => toggle(ad)} trackColor={{ true: colors.ink, false: colors.control }} />
              <Text v="secondary">{ad.isActive ? 'Showing' : 'Hidden'}</Text>
            </View>
            <IconButton name="trash-2" label="Delete ad" color={colors.textMuted} onPress={() => remove(ad)} />
          </View>
        </Card>
      ))}
    </>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: space.xxl, width: '100%', maxWidth: wide ? 1100 : CONTENT_MAX, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      {header}
      {wide ? (
        <View style={{ flexDirection: 'row', gap: space.xl, alignItems: 'flex-start' }}>
          <View style={{ width: 400, maxWidth: '45%' }}>{form}</View>
          <View style={{ flex: 1 }}>{manage}</View>
        </View>
      ) : (<>{form}{manage}</>)}
    </ScrollView>
  );
}
