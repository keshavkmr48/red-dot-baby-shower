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

export default function AddMemoryScreen() {
  const { albumId, albumTitle } = useLocalSearchParams<{ albumId: string; albumTitle?: string }>();
  const { token } = useAuth();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [filename, setFilename] = useState('photo.jpg');
  const [contentType, setContentType] = useState('image/jpeg');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (fromCamera: boolean) => {
    try {
      Haptics.selectionAsync().catch(() => {});
      const permFn = fromCamera ? ImagePicker.requestCameraPermissionsAsync : ImagePicker.requestMediaLibraryPermissionsAsync;
      const perm = await permFn();
      if (!perm.granted) {
        setError('Permission required to pick photos.');
        return;
      }
      const launch = fromCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
      const result = await launch({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.7,
        base64: true,
      } as any);
      if (result.canceled) return;
      const asset = result.assets[0];
      setImageUri(asset.uri);
      setImageBase64(asset.base64 || null);
      if (asset.fileName) setFilename(asset.fileName);
      if ((asset as any).mimeType) setContentType((asset as any).mimeType);
    } catch (e: any) {
      setError(e?.message || 'Could not pick image');
    }
  };

  const submit = async () => {
    if (!imageBase64 || !albumId || !token) {
      setError('Select a photo first.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      await Memories.uploadPhoto({
        album_id: String(albumId),
        filename,
        content_type: contentType,
        data_base64: imageBase64,
        caption: caption.trim() || undefined,
      }, token);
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
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']} testID="add-memory-screen">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} testID="add-back">
            <Feather name="arrow-left" size={20} color={Colors.onSurface} />
          </Pressable>
          <Text style={styles.title}>Add Memory</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: Spacing.xxxl }}>
          {!!albumTitle && (
            <View style={styles.albumBadge}>
              <Feather name="image" size={14} color={Colors.brandPrimary} />
              <Text style={styles.albumBadgeText}>{albumTitle}</Text>
            </View>
          )}

          {imageUri ? (
            <Pressable onPress={() => pick(false)} style={styles.previewWrap} testID="preview-image">
              <Image source={{ uri: imageUri }} style={styles.preview} contentFit="cover" />
              <View style={styles.previewOverlay}>
                <Feather name="edit-2" size={16} color="#fff" />
                <Text style={styles.previewOverlayText}>Change</Text>
              </View>
            </Pressable>
          ) : (
            <View style={styles.pickWrap}>
              <Pressable style={styles.pickBtn} onPress={() => pick(false)} testID="pick-from-library">
                <Feather name="image" size={20} color={Colors.brandPrimary} />
                <Text style={styles.pickText}>Choose from library</Text>
              </Pressable>
              <Pressable style={styles.pickBtn} onPress={() => pick(true)} testID="pick-from-camera">
                <Feather name="camera" size={20} color={Colors.brandPrimary} />
                <Text style={styles.pickText}>Take a photo</Text>
              </Pressable>
            </View>
          )}

          <Text style={styles.label}>CAPTION</Text>
          <TextInput
            value={caption}
            onChangeText={setCaption}
            placeholder="Write a little story…"
            placeholderTextColor={Colors.onSurfaceTertiary}
            multiline
            style={styles.input}
            testID="caption-input"
          />

          {error ? <Text style={styles.error} testID="add-error">{error}</Text> : null}

          <Pressable
            onPress={submit}
            disabled={uploading || !imageBase64}
            style={({ pressed }) => [styles.cta, (uploading || !imageBase64) && { opacity: 0.5 }, pressed && { opacity: 0.7 }]}
            testID="submit-memory"
          >
            {uploading ? (
              <ActivityIndicator color={Colors.onBrandPrimary} />
            ) : (
              <Text style={styles.ctaText}>Save Memory</Text>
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
  albumBadge: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    backgroundColor: Colors.brandTertiary, borderRadius: Radius.pill, marginBottom: Spacing.lg,
  },
  albumBadgeText: { fontFamily: Fonts.textMedium, color: Colors.onBrandTertiary, fontSize: FontSize.sm },
  previewWrap: { width: '100%', aspectRatio: 1, borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.surfaceSecondary },
  preview: { width: '100%', height: '100%' },
  previewOverlay: { position: 'absolute', right: Spacing.md, bottom: Spacing.md, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.pill },
  previewOverlayText: { color: '#fff', fontFamily: Fonts.textMedium, fontSize: FontSize.sm },
  pickWrap: { gap: Spacing.md },
  pickBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  pickText: { fontFamily: Fonts.textMedium, color: Colors.onSurface, fontSize: FontSize.base },
  label: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.onSurfaceTertiary, marginTop: Spacing.xl, marginBottom: Spacing.sm },
  input: { minHeight: 80, padding: Spacing.lg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, fontFamily: Fonts.text, color: Colors.onSurface, fontSize: FontSize.base, textAlignVertical: 'top' },
  error: { color: Colors.error, marginTop: Spacing.md, fontFamily: Fonts.text },
  cta: { marginTop: Spacing.xl, backgroundColor: Colors.brandPrimary, paddingVertical: Spacing.lg, borderRadius: Radius.lg, alignItems: 'center' },
  ctaText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium, fontSize: FontSize.lg, letterSpacing: 0.3 },
});
