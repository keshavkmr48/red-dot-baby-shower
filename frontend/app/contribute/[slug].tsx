import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Album, Memories } from '@/src/api/client';

type Pending = { uri: string; base64: string; filename: string; contentType: string; caption: string };

export default function ContributeScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [album, setAlbum] = useState<Album | null>(null);
  const [loadingAlbum, setLoadingAlbum] = useState(true);
  const [uploadedBy, setUploadedBy] = useState('');
  const [photos, setPhotos] = useState<Pending[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    Memories.album(String(slug))
      .then((r) => setAlbum(r.album))
      .catch((e) => setError(e?.message || 'Album not found'))
      .finally(() => setLoadingAlbum(false));
  }, [slug]);

  const pick = async () => {
    Haptics.selectionAsync().catch(() => {});
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setError('Permission required to pick photos.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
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
  };

  const submit = async () => {
    if (!photos.length) { setError('Pick at least one photo.'); return; }
    if (!slug) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload = photos.map((p) => ({
        filename: p.filename,
        content_type: p.contentType,
        data_base64: p.base64,
        caption: p.caption.trim() || undefined,
      }));
      const res = await Memories.contribute(String(slug), payload, uploadedBy.trim() || undefined);
      setSubmitted(res.length);
      setPhotos([]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e: any) {
      setError(e?.message || 'Upload failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted > 0) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <Feather name="check-circle" size={48} color={Colors.success} />
          <Text style={styles.successTitle}>Thank you!</Text>
          <Text style={styles.successBody}>
            {submitted} photo{submitted === 1 ? '' : 's'} submitted. They&apos;ll appear in the album after review.
          </Text>
          <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.xl }}>
            <Pressable onPress={() => setSubmitted(0)} style={styles.btnSecondary} testID="submit-more">
              <Text style={styles.btnSecondaryText}>Submit More</Text>
            </Pressable>
            <Pressable onPress={() => router.replace(`/album/${slug}`)} style={styles.btnPrimary} testID="back-to-album">
              <Text style={styles.btnPrimaryText}>Back to Album</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="contribute-screen">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={20} color={Colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Contribute</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: Spacing.xxxl }} keyboardShouldPersistTaps="handled">
          {loadingAlbum ? (
            <ActivityIndicator color={Colors.brandPrimary} />
          ) : album ? (
            <View style={styles.albumCard}>
              <Text style={styles.kicker}>YOU&apos;RE ADDING TO</Text>
              <Text style={styles.albumTitle}>{album.title}</Text>
              {!!album.description && <Text style={styles.albumDesc} numberOfLines={3}>{album.description}</Text>}
            </View>
          ) : (
            <Text style={styles.error}>{error || 'Album not found'}</Text>
          )}

          <Text style={styles.label}>YOUR NAME (OPTIONAL)</Text>
          <TextInput
            value={uploadedBy}
            onChangeText={setUploadedBy}
            placeholder="So the family knows who shared this"
            placeholderTextColor={Colors.onSurfaceTertiary}
            style={styles.input}
            testID="contribute-name-input"
          />

          <Pressable onPress={pick} style={styles.pickBtn} testID="contribute-pick">
            <Feather name="image" size={20} color={Colors.brandPrimary} />
            <Text style={styles.pickText}>{photos.length ? 'Add more photos' : 'Choose photos'}</Text>
          </Pressable>

          {photos.map((p, i) => (
            <View key={i} style={styles.photoRow} testID={`contribute-photo-${i}`}>
              <Image source={{ uri: p.uri }} style={styles.photoThumb} contentFit="cover" />
              <View style={{ flex: 1 }}>
                <TextInput
                  value={p.caption}
                  onChangeText={(t) => updateCaption(i, t)}
                  placeholder="Caption for this photo"
                  placeholderTextColor={Colors.onSurfaceTertiary}
                  multiline
                  style={[styles.input, { minHeight: 60, marginTop: 0 }]}
                />
                <Pressable onPress={() => removePhoto(i)} style={styles.remove} testID={`contribute-remove-${i}`}>
                  <Feather name="trash-2" size={14} color={Colors.error} />
                  <Text style={styles.removeText}>Remove</Text>
                </Pressable>
              </View>
            </View>
          ))}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            onPress={submit}
            disabled={submitting || !photos.length || !album}
            style={({ pressed }) => [styles.cta, (submitting || !photos.length || !album) && { opacity: 0.5 }, pressed && { opacity: 0.7 }]}
            testID="contribute-submit"
          >
            {submitting ? <ActivityIndicator color={Colors.onBrandPrimary} /> : (
              <Text style={styles.ctaText}>Submit for Review</Text>
            )}
          </Pressable>
          <Text style={styles.note}>Your photos will appear after a family admin approves them.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surfaceSecondary },
  headerTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  albumCard: { backgroundColor: Colors.surfaceSecondary, padding: Spacing.lg, borderRadius: Radius.lg, marginBottom: Spacing.lg },
  kicker: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.brandPrimary },
  albumTitle: { fontFamily: Fonts.display, fontSize: FontSize['2xl'], color: Colors.onSurface, marginTop: 4 },
  albumDesc: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.base, marginTop: Spacing.sm, lineHeight: 22 },
  label: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.onSurfaceTertiary, marginBottom: Spacing.sm, marginTop: Spacing.sm },
  input: { padding: Spacing.lg, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, fontFamily: Fonts.text, color: Colors.onSurface, fontSize: FontSize.base, marginBottom: Spacing.lg },
  pickBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, marginBottom: Spacing.lg },
  pickText: { fontFamily: Fonts.textMedium, color: Colors.onSurface, fontSize: FontSize.base },
  photoRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  photoThumb: { width: 88, height: 88, borderRadius: Radius.md, backgroundColor: Colors.surfaceSecondary },
  remove: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  removeText: { color: Colors.error, fontFamily: Fonts.text, fontSize: FontSize.xs },
  error: { color: Colors.error, fontFamily: Fonts.text, marginVertical: Spacing.sm },
  cta: { marginTop: Spacing.lg, backgroundColor: Colors.brandPrimary, paddingVertical: Spacing.lg, borderRadius: Radius.lg, alignItems: 'center' },
  ctaText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium, fontSize: FontSize.lg, letterSpacing: 0.3 },
  note: { fontFamily: Fonts.text, fontSize: FontSize.xs, color: Colors.onSurfaceTertiary, textAlign: 'center', marginTop: Spacing.md },
  successTitle: { fontFamily: Fonts.display, fontSize: FontSize['2xl'], color: Colors.onSurface, marginTop: Spacing.md },
  successBody: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, textAlign: 'center', marginTop: Spacing.sm, lineHeight: 22 },
  btnPrimary: { backgroundColor: Colors.brandPrimary, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderRadius: Radius.md },
  btnPrimaryText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium },
  btnSecondary: { borderWidth: 1, borderColor: Colors.border, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderRadius: Radius.md },
  btnSecondaryText: { color: Colors.onSurface, fontFamily: Fonts.textMedium },
});
