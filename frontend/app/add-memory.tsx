import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Memories } from '@/src/api/client';
import { useAuth } from '@/src/auth/auth-context';

type Pending = { uri: string; base64: string; filename: string; contentType: string; caption: string };

export default function AddMemoryScreen() {
  const { albumId, albumTitle } = useLocalSearchParams<{ albumId: string; albumTitle?: string }>();
  const { token } = useAuth();
  const [photos, setPhotos] = useState<Pending[]>([]);
  const [coverIndex, setCoverIndex] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (fromCamera: boolean) => {
    Haptics.selectionAsync().catch(() => {});
    const permFn = fromCamera ? ImagePicker.requestCameraPermissionsAsync : ImagePicker.requestMediaLibraryPermissionsAsync;
    const perm = await permFn();
    if (!perm.granted) { setError('Permission required to access photos.'); return; }
    const launch = fromCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await launch({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: !fromCamera,
      quality: 0.7,
      base64: true,
    } as any);
    if (result.canceled) return;
    const newOnes: Pending[] = result.assets.map((a) => ({
      uri: a.uri,
      base64: a.base64 || '',
      filename: a.fileName || 'photo.jpg',
      contentType: (a as any).mimeType || 'image/jpeg',
      caption: '',
    }));
    setPhotos((cur) => [...cur, ...newOnes]);
  };

  const updateCaption = (i: number, caption: string) => {
    setPhotos((cur) => cur.map((p, idx) => (idx === i ? { ...p, caption } : p)));
  };

  const removePhoto = (i: number) => {
    setPhotos((cur) => cur.filter((_, idx) => idx !== i));
    setCoverIndex((c) => (c === i ? 0 : c > i ? c - 1 : c));
  };

  const submit = async () => {
    if (!photos.length) { setError('Add at least one photo.'); return; }
    if (!albumId || !token) { setError('Missing album.'); return; }
    setUploading(true);
    setError(null);
    try {
      const payload = photos.map((p, i) => ({
        filename: p.filename,
        content_type: p.contentType,
        data_base64: p.base64,
        caption: p.caption.trim() || undefined,
        is_cover: i === coverIndex,
      }));
      await Memories.uploadPhotos(String(albumId), payload, token);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.back();
    } catch (e: any) {
      setError(e?.message || 'Upload failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="add-memory-screen">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} testID="add-back">
            <Feather name="arrow-left" size={20} color={Colors.onSurface} />
          </Pressable>
          <Text style={styles.title}>Add Memories</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: Spacing.xxxl }} keyboardShouldPersistTaps="handled">
          {!!albumTitle && (
            <View style={styles.albumBadge}>
              <Feather name="image" size={14} color={Colors.brandPrimary} />
              <Text style={styles.albumBadgeText}>{albumTitle}</Text>
            </View>
          )}

          <View style={styles.pickWrap}>
            <Pressable style={styles.pickBtn} onPress={() => pick(false)} testID="pick-library">
              <Feather name="image" size={20} color={Colors.brandPrimary} />
              <Text style={styles.pickText}>From library</Text>
            </Pressable>
            <Pressable style={styles.pickBtn} onPress={() => pick(true)} testID="pick-camera">
              <Feather name="camera" size={20} color={Colors.brandPrimary} />
              <Text style={styles.pickText}>Take photo</Text>
            </Pressable>
          </View>

          {photos.length > 0 && (
            <Text style={styles.hint}>Tap a thumbnail to mark it as the album cover.</Text>
          )}

          {photos.map((p, i) => (
            <View key={i} style={styles.photoRow} testID={`add-photo-${i}`}>
              <Pressable onPress={() => setCoverIndex(i)} style={[styles.thumbWrap, coverIndex === i && styles.thumbActive]}>
                <Image source={{ uri: p.uri }} style={styles.thumb} contentFit="cover" />
                {coverIndex === i && (
                  <View style={styles.coverBadge}>
                    <Feather name="star" size={11} color={Colors.onBrandPrimary} />
                    <Text style={styles.coverBadgeText}>COVER</Text>
                  </View>
                )}
              </Pressable>
              <View style={{ flex: 1 }}>
                <TextInput
                  value={p.caption}
                  onChangeText={(t) => updateCaption(i, t)}
                  placeholder="Caption…"
                  placeholderTextColor={Colors.onSurfaceTertiary}
                  multiline
                  style={[styles.input, { minHeight: 60 }]}
                />
                <Pressable onPress={() => removePhoto(i)} style={styles.remove}>
                  <Feather name="trash-2" size={14} color={Colors.error} />
                  <Text style={styles.removeText}>Remove</Text>
                </Pressable>
              </View>
            </View>
          ))}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            onPress={submit}
            disabled={uploading || photos.length === 0}
            style={({ pressed }) => [styles.cta, (uploading || photos.length === 0) && { opacity: 0.5 }, pressed && { opacity: 0.7 }]}
            testID="submit-memory"
          >
            {uploading ? <ActivityIndicator color={Colors.onBrandPrimary} /> : (
              <Text style={styles.ctaText}>Save {photos.length || ''} Memor{photos.length === 1 ? 'y' : 'ies'}</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surfaceSecondary },
  title: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface },
  albumBadge: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, alignSelf: 'flex-start', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, backgroundColor: Colors.brandTertiary, borderRadius: Radius.pill, marginBottom: Spacing.lg },
  albumBadgeText: { fontFamily: Fonts.textMedium, color: Colors.onBrandTertiary, fontSize: FontSize.sm },
  pickWrap: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.lg },
  pickBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, padding: Spacing.lg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  pickText: { fontFamily: Fonts.textMedium, color: Colors.onSurface, fontSize: FontSize.base },
  hint: { fontFamily: Fonts.text, color: Colors.onSurfaceTertiary, fontSize: FontSize.xs, marginBottom: Spacing.md, letterSpacing: 0.3 },
  photoRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  thumbWrap: { width: 96, height: 96, borderRadius: Radius.md, overflow: 'hidden', backgroundColor: Colors.surfaceSecondary, borderWidth: 2, borderColor: 'transparent' },
  thumbActive: { borderColor: Colors.brandPrimary },
  thumb: { width: '100%', height: '100%' },
  coverBadge: { position: 'absolute', bottom: 4, left: 4, right: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: Colors.brandPrimary, paddingVertical: 3, borderRadius: Radius.sm },
  coverBadgeText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium, fontSize: 9, letterSpacing: 0.8 },
  input: { padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, fontFamily: Fonts.text, color: Colors.onSurface, fontSize: FontSize.base, textAlignVertical: 'top' },
  remove: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  removeText: { color: Colors.error, fontFamily: Fonts.text, fontSize: FontSize.xs },
  error: { color: Colors.error, fontFamily: Fonts.text, marginTop: Spacing.md },
  cta: { marginTop: Spacing.xl, backgroundColor: Colors.brandPrimary, paddingVertical: Spacing.lg, borderRadius: Radius.lg, alignItems: 'center' },
  ctaText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium, fontSize: FontSize.lg, letterSpacing: 0.3 },
});
