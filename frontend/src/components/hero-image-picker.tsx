import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Memories } from '@/src/api/client';

type Props = {
  value: string;
  onChange: (url: string) => void;
  token: string | null;
  folder?: string;
  label?: string;
};

export default function HeroImagePicker({ value, onChange, token, folder = 'occasions', label = 'Hero / cover image' }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async () => {
    if (!token) { setError('Sign in to upload.'); return; }
    Haptics.selectionAsync().catch(() => {});
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setError('Permission required to pick photos.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: true,
    } as any);
    if (result.canceled) return;
    const a = result.assets[0];
    setUploading(true);
    setError(null);
    try {
      const res = await Memories.uploadImage({
        filename: a.fileName || 'cover.jpg',
        content_type: (a as any).mimeType || 'image/jpeg',
        data_base64: a.base64 || '',
        folder,
      }, token);
      onChange(res.url);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e: any) {
      setError(e?.message || 'Upload failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setUploading(false);
    }
  };

  return (
    <View>
      <Text style={styles.label}>{label.toUpperCase()}</Text>
      {value ? (
        <Pressable style={styles.preview} onPress={pick} testID="hero-picker-preview">
          <Image source={{ uri: value }} style={styles.previewImg} contentFit="cover" />
          <View style={styles.previewOverlay}>
            {uploading ? <ActivityIndicator color="#fff" /> : (
              <>
                <Feather name="edit-2" size={16} color="#fff" />
                <Text style={styles.previewOverlayText}>Change image</Text>
              </>
            )}
          </View>
        </Pressable>
      ) : (
        <Pressable style={styles.dropzone} onPress={pick} testID="hero-picker-empty">
          {uploading ? (
            <ActivityIndicator color={Colors.brandPrimary} />
          ) : (
            <>
              <Feather name="image" size={26} color={Colors.brandPrimary} />
              <Text style={styles.dropzoneTitle}>Choose a hero image</Text>
              <Text style={styles.dropzoneSub}>JPG or PNG · uploaded to Supabase</Text>
            </>
          )}
        </Pressable>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.onSurfaceTertiary, marginBottom: Spacing.sm },
  preview: { aspectRatio: 16 / 10, borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.surfaceSecondary, marginBottom: Spacing.lg },
  previewImg: { width: '100%', height: '100%' },
  previewOverlay: { position: 'absolute', right: Spacing.md, bottom: Spacing.md, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.pill },
  previewOverlayText: { color: '#fff', fontFamily: Fonts.textMedium, fontSize: FontSize.sm },
  dropzone: { borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.borderStrong, borderRadius: Radius.lg, padding: Spacing.xl, alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: Colors.surfaceSecondary, marginBottom: Spacing.lg },
  dropzoneTitle: { fontFamily: Fonts.textMedium, color: Colors.onSurface, fontSize: FontSize.base, marginTop: 6 },
  dropzoneSub: { fontFamily: Fonts.text, color: Colors.onSurfaceTertiary, fontSize: FontSize.xs },
  error: { color: Colors.error, fontFamily: Fonts.text, marginBottom: Spacing.md },
});
