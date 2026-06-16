import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Category, Memories } from '@/src/api/client';
import { useAuth } from '@/src/auth/auth-context';
import { getTemplate, templates, TemplateKey } from '@/src/templates';
import { Chips, Field } from './create-album';

export default function CreateOccasionScreen() {
  const { token } = useAuth();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [description, setDescription] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'draft' | 'hidden'>('public');
  const [templateKey, setTemplateKey] = useState<TemplateKey>('classic-story');
  const [templateConfig, setTemplateConfig] = useState<Record<string, string>>({});
  const [cats, setCats] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { Memories.categories().then(setCats).catch(() => {}); }, []);

  const tmpl = useMemo(() => getTemplate(templateKey), [templateKey]);

  // Reset template config defaults when template changes
  useEffect(() => {
    const defaults: Record<string, string> = {};
    tmpl.fields.forEach((f) => { if (f.defaultValue) defaults[f.key] = f.defaultValue; });
    setTemplateConfig(defaults);
  }, [tmpl]);

  const updateConfig = (key: string, value: string) => {
    setTemplateConfig((cur) => ({ ...cur, [key]: value }));
  };

  const submit = async () => {
    if (!title.trim()) { setError('Title is required'); return; }
    if (!category) { setError('Choose a category'); return; }
    if (!token) { setError('Not signed in'); return; }
    setSubmitting(true);
    setError(null);
    try {
      const created = await Memories.createOccasion({
        title: title.trim(),
        category,
        event_date: eventDate || undefined,
        description: description || undefined,
        cover_image_url: coverImageUrl || undefined,
        visibility,
        template_key: templateKey,
        template_config: templateConfig,
      } as any, token);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace(`/occasion/${created.slug}`);
    } catch (e: any) {
      setError(e?.message || 'Failed to create occasion');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="create-occasion-screen">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} testID="create-occasion-back">
            <Feather name="arrow-left" size={20} color={Colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>New Occasion</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: Spacing.xxxl }} keyboardShouldPersistTaps="handled">
          <Field label="OCCASION TITLE">
            <TextInput value={title} onChangeText={setTitle} placeholder="Naming Ceremony" placeholderTextColor={Colors.onSurfaceTertiary} style={styles.input} testID="occ-title-input" />
          </Field>
          <Field label="CATEGORY">
            <Chips items={cats.map((c) => ({ id: c.name, label: c.name }))} selected={category} onSelect={setCategory} prefix="occ-category" />
          </Field>
          <Field label="EVENT DATE">
            <TextInput value={eventDate} onChangeText={setEventDate} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.onSurfaceTertiary} style={styles.input} testID="occ-date-input" />
          </Field>
          <Field label="COVER IMAGE URL (OPTIONAL)">
            <TextInput value={coverImageUrl} onChangeText={setCoverImageUrl} placeholder="https://…" autoCapitalize="none" placeholderTextColor={Colors.onSurfaceTertiary} style={styles.input} testID="occ-cover-input" />
          </Field>
          <Field label="VISIBILITY">
            <Chips items={[
              { id: 'public', label: 'Public' },
              { id: 'draft', label: 'Draft' },
              { id: 'hidden', label: 'Hidden' },
            ]} selected={visibility} onSelect={(v) => setVisibility(v as any)} prefix="occ-visibility" />
          </Field>
          <Field label="OCCASION NOTE">
            <TextInput
              value={description} onChangeText={setDescription}
              placeholder="A short story for the occasion corner…"
              placeholderTextColor={Colors.onSurfaceTertiary}
              multiline
              style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]}
              testID="occ-desc-input"
            />
          </Field>

          {/* Templates */}
          <Text style={styles.sectionLabel}>DEDICATED PAGE TEMPLATE</Text>
          <Text style={styles.sectionSub}>Choose how the dedicated page tells this occasion&apos;s story.</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tmplRow}>
            {templates.map((t) => {
              const active = t.key === templateKey;
              return (
                <Pressable
                  key={t.key}
                  style={[styles.tmplCard, active && { borderColor: t.accentColor, backgroundColor: '#FFF' }]}
                  onPress={() => setTemplateKey(t.key)}
                  testID={`template-${t.key}`}
                >
                  <View style={[styles.tmplBar, { backgroundColor: t.accentColor }]} />
                  <View style={styles.tmplBody}>
                    <Text style={styles.tmplName}>{t.name}</Text>
                    <Text style={styles.tmplDesc} numberOfLines={2}>{t.description}</Text>
                    <Text style={styles.tmplBest}>Best for: {t.bestFor}</Text>
                    {active && (
                      <View style={[styles.tmplCheck, { backgroundColor: t.accentColor }]}>
                        <Feather name="check" size={12} color="#fff" />
                      </View>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Template-specific fields */}
          {tmpl.fields.length > 0 && (
            <View style={styles.tmplFields}>
              <Text style={styles.sectionSub}>Fields for &quot;{tmpl.name}&quot;</Text>
              {tmpl.fields.map((f) => (
                <Field key={f.key} label={f.label.toUpperCase()}>
                  <TextInput
                    value={templateConfig[f.key] || ''}
                    onChangeText={(t) => updateConfig(f.key, t)}
                    placeholder={f.placeholder || (f.kind === 'color' ? '#A65C47' : '')}
                    placeholderTextColor={Colors.onSurfaceTertiary}
                    multiline={f.kind === 'textarea'}
                    autoCapitalize={f.kind === 'color' ? 'none' : undefined}
                    style={[styles.input, f.kind === 'textarea' && { minHeight: 80, textAlignVertical: 'top' }]}
                    testID={`tmpl-field-${f.key}`}
                  />
                </Field>
              ))}
            </View>
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            onPress={submit}
            disabled={submitting}
            style={({ pressed }) => [styles.cta, submitting && { opacity: 0.5 }, pressed && { opacity: 0.7 }]}
            testID="create-occasion-submit"
          >
            {submitting ? <ActivityIndicator color={Colors.onBrandPrimary} /> : <Text style={styles.ctaText}>Add Occasion</Text>}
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
  headerTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface },
  input: { padding: Spacing.lg, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, fontFamily: Fonts.text, color: Colors.onSurface, fontSize: FontSize.base },
  sectionLabel: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.brandPrimary, marginTop: Spacing.lg, marginBottom: 4 },
  sectionSub: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, marginBottom: Spacing.md, fontSize: FontSize.sm },
  tmplRow: { gap: Spacing.md, paddingBottom: Spacing.sm, paddingRight: Spacing.lg },
  tmplCard: { width: 220, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', backgroundColor: Colors.surfaceSecondary },
  tmplBar: { height: 5, width: '100%' },
  tmplBody: { padding: Spacing.md },
  tmplName: { fontFamily: Fonts.display, fontSize: FontSize.lg, color: Colors.onSurface },
  tmplDesc: { fontFamily: Fonts.text, fontSize: FontSize.sm, color: Colors.onSurfaceSecondary, marginTop: 4, lineHeight: 18 },
  tmplBest: { fontFamily: Fonts.text, fontSize: FontSize.xs, color: Colors.onSurfaceTertiary, marginTop: 6, letterSpacing: 0.3 },
  tmplCheck: { position: 'absolute', top: Spacing.sm, right: Spacing.sm, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  tmplFields: { marginTop: Spacing.lg },
  error: { color: Colors.error, fontFamily: Fonts.text, marginBottom: Spacing.md },
  cta: { marginTop: Spacing.lg, backgroundColor: Colors.brandPrimary, paddingVertical: Spacing.lg, borderRadius: Radius.lg, alignItems: 'center' },
  ctaText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium, fontSize: FontSize.lg, letterSpacing: 0.3 },
});
