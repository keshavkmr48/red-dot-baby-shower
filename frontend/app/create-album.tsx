import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Category, Memories, Occasion } from '@/src/api/client';
import { useAuth } from '@/src/auth/auth-context';

export default function CreateAlbumScreen() {
  const { token } = useAuth();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('');
  const [eventDate, setEventDate] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'draft' | 'hidden'>('public');
  const [contributionEnabled, setContributionEnabled] = useState(true);
  const [occasionId, setOccasionId] = useState<string | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Memories.categories().then(setCats).catch(() => {});
    Memories.occasions(undefined, true).then(setOccasions).catch(() => {});
  }, []);

  const submit = async () => {
    if (!title.trim()) { setError('Title is required'); return; }
    if (!token) { setError('Not signed in'); return; }
    setSubmitting(true);
    setError(null);
    try {
      const created = await Memories.createAlbum({
        title: title.trim(),
        category: category || undefined,
        event_date: eventDate || undefined,
        description: description || undefined,
        visibility,
        contribution_enabled: contributionEnabled,
        occasion_id: occasionId || undefined,
      } as any, token);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace(`/album/${created.slug}`);
    } catch (e: any) {
      setError(e?.message || 'Failed to create album');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="create-album-screen">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} testID="create-album-back">
            <Feather name="arrow-left" size={20} color={Colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>New Album</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: Spacing.xxxl }} keyboardShouldPersistTaps="handled">
          <Field label="EVENT TITLE">
            <TextInput value={title} onChangeText={setTitle} placeholder="First Birthday" placeholderTextColor={Colors.onSurfaceTertiary} style={styles.input} testID="album-title-input" />
          </Field>

          <Field label="CATEGORY">
            <Chips items={[{ id: '', label: 'None' }, ...cats.map((c) => ({ id: c.name, label: c.name }))]} selected={category} onSelect={setCategory} prefix="album-category" />
          </Field>

          <Field label="EVENT DATE">
            <TextInput value={eventDate} onChangeText={setEventDate} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.onSurfaceTertiary} style={styles.input} testID="album-date-input" />
          </Field>

          <Field label="RELATED OCCASION">
            <Chips
              items={[{ id: '', label: 'None' }, ...occasions.map((o) => ({ id: o.id, label: o.title }))]}
              selected={occasionId || ''}
              onSelect={(id) => setOccasionId(id || null)}
              prefix="album-occasion"
            />
          </Field>

          <Field label="VISIBILITY">
            <Chips
              items={[
                { id: 'public', label: 'Public' },
                { id: 'draft', label: 'Draft' },
                { id: 'hidden', label: 'Hidden' },
              ]}
              selected={visibility}
              onSelect={(v) => setVisibility(v as any)}
              prefix="album-visibility"
            />
          </Field>

          <Pressable style={styles.toggle} onPress={() => setContributionEnabled((v) => !v)} testID="album-contribution-toggle">
            <Feather name={contributionEnabled ? 'check-square' : 'square'} size={20} color={Colors.brandPrimary} />
            <Text style={styles.toggleText}>Allow guest uploads (with admin approval)</Text>
          </Pressable>

          <Field label="EVENT STORY">
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="What happened, who was there, why this matters…"
              placeholderTextColor={Colors.onSurfaceTertiary}
              multiline
              style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]}
              testID="album-description-input"
            />
          </Field>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            onPress={submit}
            disabled={submitting}
            style={({ pressed }) => [styles.cta, submitting && { opacity: 0.5 }, pressed && { opacity: 0.7 }]}
            testID="create-album-submit"
          >
            {submitting ? <ActivityIndicator color={Colors.onBrandPrimary} /> : <Text style={styles.ctaText}>Create Album</Text>}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: Spacing.lg }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

export function Chips({ items, selected, onSelect, prefix }: { items: { id: string; label: string }[]; selected: string; onSelect: (v: string) => void; prefix?: string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, paddingVertical: 2 }}>
      {items.map((it) => {
        const active = it.id === selected;
        return (
          <Pressable
            key={`${it.id || 'none'}-${it.label}`}
            onPress={() => onSelect(it.id)}
            style={[styles.chip, active ? styles.chipActive : styles.chipInactive]}
            testID={`${prefix}-${it.id || 'none'}`}
          >
            <Text style={[styles.chipText, active ? { color: Colors.onBrandPrimary } : { color: Colors.onSurfaceSecondary }]}>{it.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surfaceSecondary },
  headerTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface },
  label: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.onSurfaceTertiary, marginBottom: Spacing.sm },
  input: { padding: Spacing.lg, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, fontFamily: Fonts.text, color: Colors.onSurface, fontSize: FontSize.base },
  chip: { height: 36, paddingHorizontal: Spacing.md, borderRadius: Radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipInactive: { borderColor: Colors.border, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.brandPrimary, backgroundColor: Colors.brandPrimary },
  chipText: { fontFamily: Fonts.text, fontSize: FontSize.sm, letterSpacing: 0.3 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.md, marginBottom: Spacing.sm },
  toggleText: { fontFamily: Fonts.text, color: Colors.onSurface, fontSize: FontSize.base },
  error: { color: Colors.error, fontFamily: Fonts.text, marginBottom: Spacing.md },
  cta: { marginTop: Spacing.lg, backgroundColor: Colors.brandPrimary, paddingVertical: Spacing.lg, borderRadius: Radius.lg, alignItems: 'center' },
  ctaText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium, fontSize: FontSize.lg, letterSpacing: 0.3 },
});
