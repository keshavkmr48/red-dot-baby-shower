import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Memories, Occasion } from '@/src/api/client';
import { useAuth } from '@/src/auth/auth-context';
import { getTemplate, templates, TemplateKey } from '@/src/templates';
import HeroImagePicker from '@/src/components/hero-image-picker';
import { Chips, Field } from '../create-album';

export default function EditOccasionScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { token } = useAuth();
  const [occ, setOcc] = useState<Occasion | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'draft' | 'hidden'>('public');
  const [templateKey, setTemplateKey] = useState<TemplateKey>('classic-story');
  const [templateConfig, setTemplateConfig] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        const { occasion } = await Memories.occasion(String(slug));
        setOcc(occasion);
        setTitle(occasion.title);
        setDescription(occasion.description || '');
        setCoverImageUrl(occasion.cover_image_url || '');
        setVisibility((occasion.visibility as any) || 'public');
        setTemplateKey((occasion.template_key as TemplateKey) || 'classic-story');
        setTemplateConfig((occasion.template_config || {}) as Record<string, string>);
      } catch (e: any) {
        setError(e?.message || 'Could not load');
      } finally { setLoading(false); }
    })();
  }, [slug]);

  const tmpl = useMemo(() => getTemplate(templateKey), [templateKey]);

  const updateConfig = (key: string, value: string) => {
    setTemplateConfig((cur) => ({ ...cur, [key]: value }));
  };

  const save = async () => {
    if (!occ || !token) return;
    if (!title.trim()) { setError('Title is required'); return; }
    setSubmitting(true);
    setError(null);
    try {
      await Memories.patchOccasion(occ.id, {
        title: title.trim(),
        description: description || undefined,
        cover_image_url: coverImageUrl || undefined,
        visibility,
        template_key: templateKey,
        template_config: templateConfig,
      } as any, token);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace(`/occasion/${occ.slug}`);
    } catch (e: any) {
      setError(e?.message || 'Save failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <View style={[styles.center, { backgroundColor: Colors.surface, flex: 1 }]}><ActivityIndicator color={Colors.brandPrimary} /></View>;
  }
  if (!occ) {
    return <SafeAreaView style={styles.screen}><View style={styles.center}><Text style={styles.error}>{error || 'Not found'}</Text></View></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="edit-occasion-screen">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} testID="edit-occ-back">
            <Feather name="arrow-left" size={20} color={Colors.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Edit Occasion</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: Spacing.xxxl }} keyboardShouldPersistTaps="handled">
          <Field label="OCCASION TITLE">
            <TextInput value={title} onChangeText={setTitle} style={styles.input} testID="edit-title-input" />
          </Field>
          <Field label="COVER IMAGE">
            <HeroImagePicker value={coverImageUrl} onChange={setCoverImageUrl} token={token} folder="occasions" />
          </Field>
          <Field label="VISIBILITY">
            <Chips items={[
              { id: 'public', label: 'Public' },
              { id: 'draft', label: 'Draft' },
              { id: 'hidden', label: 'Hidden' },
            ]} selected={visibility} onSelect={(v) => setVisibility(v as any)} prefix="edit-vis" />
          </Field>
          <Field label="OCCASION NOTE">
            <TextInput
              value={description} onChangeText={setDescription}
              multiline
              style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]}
              testID="edit-desc-input"
            />
          </Field>

          <Text style={styles.sectionLabel}>DEDICATED PAGE TEMPLATE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tmplRow}>
            {templates.map((t) => {
              const active = t.key === templateKey;
              return (
                <Pressable
                  key={t.key}
                  style={[styles.tmplCard, active && { borderColor: t.accentColor, backgroundColor: '#FFF' }]}
                  onPress={() => setTemplateKey(t.key)}
                  testID={`edit-template-${t.key}`}
                >
                  <View style={[styles.tmplBar, { backgroundColor: t.accentColor }]} />
                  <View style={styles.tmplBody}>
                    <Text style={styles.tmplName}>{t.name}</Text>
                    <Text style={styles.tmplDesc} numberOfLines={2}>{t.description}</Text>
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

          {tmpl.fields.length > 0 && (
            <View style={{ marginTop: Spacing.md }}>
              <Text style={styles.helper}>Fields for &quot;{tmpl.name}&quot;</Text>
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
                    testID={`edit-tmpl-${f.key}`}
                  />
                </Field>
              ))}
            </View>
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            onPress={save}
            disabled={submitting}
            style={({ pressed }) => [styles.cta, submitting && { opacity: 0.5 }, pressed && { opacity: 0.7 }]}
            testID="edit-save"
          >
            {submitting ? <ActivityIndicator color={Colors.onBrandPrimary} /> : <Text style={styles.ctaText}>Save Changes</Text>}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surfaceSecondary },
  headerTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface },
  input: { padding: Spacing.lg, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, fontFamily: Fonts.text, color: Colors.onSurface, fontSize: FontSize.base },
  sectionLabel: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.brandPrimary, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  helper: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.sm, marginBottom: Spacing.sm },
  tmplRow: { gap: Spacing.md, paddingBottom: Spacing.sm, paddingRight: Spacing.lg },
  tmplCard: { width: 220, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', backgroundColor: Colors.surfaceSecondary },
  tmplBar: { height: 5, width: '100%' },
  tmplBody: { padding: Spacing.md, position: 'relative' },
  tmplName: { fontFamily: Fonts.display, fontSize: FontSize.lg, color: Colors.onSurface },
  tmplDesc: { fontFamily: Fonts.text, fontSize: FontSize.sm, color: Colors.onSurfaceSecondary, marginTop: 4, lineHeight: 18 },
  tmplCheck: { position: 'absolute', top: Spacing.sm, right: Spacing.sm, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  error: { color: Colors.error, fontFamily: Fonts.text, marginBottom: Spacing.md },
  cta: { marginTop: Spacing.lg, backgroundColor: Colors.brandPrimary, paddingVertical: Spacing.lg, borderRadius: Radius.lg, alignItems: 'center' },
  ctaText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium, fontSize: FontSize.lg, letterSpacing: 0.3 },
});
