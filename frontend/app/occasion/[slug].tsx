import { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Album, Memories, Occasion } from '@/src/api/client';
import { getTemplate, TemplateKey } from '@/src/templates';
import { useAuth } from '@/src/auth/auth-context';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1557446772-0985ac892643?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80';
const W = Dimensions.get('window').width;

function formatDate(d: string | null) {
  if (!d) return '';
  try { return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); } catch { return d; }
}

export default function OccasionDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { isAdmin } = useAuth();
  const [occ, setOcc] = useState<Occasion | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        const r = await Memories.occasion(String(slug));
        setOcc(r.occasion);
        setAlbums(r.albums);
      } catch (e: any) {
        setError(e?.message || 'Could not load occasion');
      } finally { setLoading(false); }
    })();
  }, [slug]);

  if (loading) {
    return <View style={[styles.center, { backgroundColor: Colors.surface }]}><ActivityIndicator color={Colors.brandPrimary} /></View>;
  }
  if (error || !occ) {
    return (
      <SafeAreaView style={styles.screen}>
        <Pressable onPress={() => router.back()} style={styles.backFloat}><Feather name="arrow-left" size={20} color={Colors.onSurface} /></Pressable>
        <View style={styles.center}><Text style={styles.errorText}>{error || 'Not found'}</Text></View>
      </SafeAreaView>
    );
  }

  const tmpl = getTemplate(occ.template_key || 'classic-story');
  const cfg = (occ.template_config || {}) as Record<string, string>;
  const accent = (cfg.accentColor && /^#[0-9a-f]{6}$/i.test(cfg.accentColor)) ? cfg.accentColor : tmpl.accentColor;

  return (
    <View style={styles.screen} testID="occasion-detail-screen">
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxxl }}>
        {/* Template badge + admin edit */}
        <View style={styles.topRow}>
          <View style={[styles.tmplBadge, { backgroundColor: accent + '22', borderColor: accent }]}>
            <View style={[styles.tmplDot, { backgroundColor: accent }]} />
            <Text style={[styles.tmplLabel, { color: accent }]}>{tmpl.name.toUpperCase()}</Text>
          </View>
          {isAdmin && (
            <Pressable
              onPress={() => router.push(`/edit-occasion/${occ.slug}`)}
              style={[styles.editBtn, { borderColor: accent }]}
              testID="edit-occasion-btn"
            >
              <Feather name="edit-2" size={12} color={accent} />
              <Text style={[styles.editText, { color: accent }]}>Edit</Text>
            </Pressable>
          )}
        </View>

        {/* Hero */}
        <Hero occ={occ} accent={accent} cfg={cfg} tmplKey={tmpl.key as TemplateKey} />

        {/* Template body */}
        <TemplateBody occ={occ} accent={accent} cfg={cfg} tmplKey={tmpl.key as TemplateKey} />

        {/* Milestones (if cfg.milestonesJson present) */}
        <Milestones cfg={cfg} accent={accent} />

        {/* Wishes for red-dot-journey */}
        {tmpl.key === 'red-dot-journey' && <WishesSection occasionId={occ.id} accent={accent} cfg={cfg} />}

        {/* Albums */}
        <View style={styles.section}>
          <View style={[styles.accentLine, { backgroundColor: accent }]} />
          <Text style={[styles.sectionLabel, { color: accent }]}>ALBUMS</Text>
          <Text style={styles.sectionTitle}>{cfg.sectionTitle || 'Photos from this occasion'}</Text>
        </View>

        {albums.length === 0 ? (
          <View style={[styles.center, { paddingVertical: Spacing.xl }]}>
            <Text style={styles.emptyBody}>No albums yet for this occasion.</Text>
          </View>
        ) : (
          <View style={styles.albumGrid}>
            {albums.map((a) => (
              <Pressable key={a.id} style={styles.albumCard} onPress={() => router.push(`/album/${a.slug}`)} testID={`occasion-album-${a.slug}`}>
                <Image source={{ uri: a.cover_photo_url || FALLBACK_IMG }} style={styles.albumImg} contentFit="cover" transition={300} />
                <View style={styles.albumBody}>
                  <Text style={styles.albumTitle} numberOfLines={2}>{a.title}</Text>
                  {!!a.event_date && <Text style={styles.albumDate}>{formatDate(a.event_date)}</Text>}
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Hero({ occ, accent, cfg, tmplKey }: { occ: Occasion; accent: string; cfg: Record<string, string>; tmplKey: TemplateKey }) {
  const eyebrow = cfg.eyebrow || cfg.heroLabel || cfg.magazineSection || cfg.scrapbookLabel || cfg.galleryLabel || cfg.posterLine || cfg.journeyLabel || cfg.inviteLine || occ.category;

  if (tmplKey === 'invitation') {
    // Centered, formal
    return (
      <View style={{ paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.lg, alignItems: 'center', borderTopColor: accent, borderBottomColor: accent, borderTopWidth: 2, borderBottomWidth: 2, marginHorizontal: Spacing.lg, marginTop: Spacing.lg }}>
        <Text style={[styles.heroKickerCenter, { color: accent }]}>{(eyebrow || '').toUpperCase()}</Text>
        <Text style={styles.heroTitleCenter}>{occ.title}</Text>
        {!!cfg.hostLine && <Text style={styles.heroSubtleCenter}>{cfg.hostLine}</Text>}
        {!!occ.event_date && <Text style={styles.heroDateCenter}>{formatDate(occ.event_date)}</Text>}
        {!!cfg.ceremonyNote && <Text style={styles.heroBody}>{cfg.ceremonyNote}</Text>}
        {!!cfg.dressCode && <Text style={[styles.heroFooterNote, { color: accent }]}>{cfg.dressCode}</Text>}
      </View>
    );
  }

  return (
    <View style={styles.heroWrap}>
      <Image source={{ uri: occ.cover_image_url || FALLBACK_IMG }} style={styles.hero} contentFit="cover" transition={400} />
      <LinearGradient colors={['transparent', 'rgba(44,42,38,0.85)']} style={styles.heroScrim} />
      <SafeAreaView style={styles.heroSafe} edges={['top']}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}><Feather name="arrow-left" size={20} color={Colors.onSurfaceInverse} /></Pressable>
      </SafeAreaView>
      <View style={styles.heroBottom}>
        {!!eyebrow && <Text style={[styles.heroKicker, { color: accent }]}>{eyebrow.toUpperCase()}</Text>}
        <Text style={styles.heroTitle}>{occ.title}</Text>
        {!!occ.event_date && <Text style={styles.heroDate}>{formatDate(occ.event_date)}</Text>}
        {!!cfg.heroSubtitle && <Text style={styles.heroDate}>{cfg.heroSubtitle}</Text>}
      </View>
    </View>
  );
}

function TemplateBody({ occ, accent, cfg, tmplKey }: { occ: Occasion; accent: string; cfg: Record<string, string>; tmplKey: TemplateKey }) {
  const desc = occ.description;
  switch (tmplKey) {
    case 'classic-story':
      return (
        <View style={styles.body}>
          {!!cfg.intro && <Text style={styles.lead}>{cfg.intro}</Text>}
          {!!desc && <Text style={styles.bodyText}>{desc}</Text>}
          {!!cfg.sidebarNote && (
            <View style={[styles.sideNote, { borderLeftColor: accent }]}>
              <Text style={styles.sideNoteText}>{cfg.sidebarNote}</Text>
            </View>
          )}
        </View>
      );
    case 'photo-first':
      return (
        <View style={styles.body}>
          {!!cfg.heroCaption && <Text style={[styles.captionMuted, { color: accent }]}>{cfg.heroCaption}</Text>}
          {!!desc && <Text style={styles.bodyText}>{desc}</Text>}
          {!!cfg.pullQuote && <Text style={[styles.pullQuote, { borderLeftColor: accent }]}>&ldquo;{cfg.pullQuote}&rdquo;</Text>}
        </View>
      );
    case 'magazine-feature':
      return (
        <View style={styles.body}>
          {!!cfg.dek && <Text style={styles.dek}>{cfg.dek}</Text>}
          {!!cfg.byline && <Text style={[styles.byline, { color: accent }]}>{cfg.byline.toUpperCase()}</Text>}
          {!!desc && <Text style={styles.bodyText}>{desc}</Text>}
          {!!cfg.pullQuote && <Text style={[styles.pullQuoteCenter, { color: accent }]}>&ldquo;{cfg.pullQuote}&rdquo;</Text>}
        </View>
      );
    case 'timeline':
      return (
        <View style={styles.body}>
          {!!desc && <Text style={styles.bodyText}>{desc}</Text>}
          {(['chapterOne', 'chapterTwo', 'chapterThree'] as const).map((k, i) => {
            const title = cfg[k]; const text = cfg[`${k}Text` as keyof typeof cfg];
            if (!title && !text) return null;
            return (
              <View key={k} style={styles.chapter}>
                <View style={[styles.chapterDot, { backgroundColor: accent }]}>
                  <Text style={styles.chapterDotText}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  {!!title && <Text style={styles.chapterTitle}>{title}</Text>}
                  {!!text && <Text style={styles.bodyText}>{text}</Text>}
                </View>
              </View>
            );
          })}
        </View>
      );
    case 'celebration':
      return (
        <View style={styles.body}>
          {!!cfg.bigWord && <Text style={[styles.bigWord, { color: accent }]}>{cfg.bigWord}</Text>}
          {!!desc && <Text style={styles.bodyText}>{desc}</Text>}
          {!!cfg.memoryNote && <Text style={[styles.memoryNote, { color: accent }]}>{cfg.memoryNote}</Text>}
        </View>
      );
    case 'travel-journal':
      return (
        <View style={styles.body}>
          <View style={[styles.tagRow]}>
            {!!cfg.place && <Tag color={accent} icon="map-pin" label={cfg.place} />}
            {!!cfg.route && <Tag color={accent} icon="navigation" label={cfg.route} />}
            {!!cfg.weatherMood && <Tag color={accent} icon="sun" label={cfg.weatherMood} />}
          </View>
          {!!desc && <Text style={styles.bodyText}>{desc}</Text>}
          {!!cfg.travelNote && <Text style={[styles.sideNote, { borderLeftColor: accent }]}><Text style={styles.sideNoteText}>{cfg.travelNote}</Text></Text>}
        </View>
      );
    case 'milestone-letter':
      return (
        <View style={[styles.body, styles.letter]}>
          {!!cfg.letterTo && <Text style={styles.letterTo}>{cfg.letterTo},</Text>}
          {!!cfg.openingLine && <Text style={styles.letterText}>{cfg.openingLine}</Text>}
          {!!desc && <Text style={styles.letterText}>{desc}</Text>}
          {!!cfg.promise && <Text style={[styles.letterText, { fontStyle: 'italic' }]}>{cfg.promise}</Text>}
          {!!cfg.signature && <Text style={[styles.letterSign, { color: accent }]}>{cfg.signature}</Text>}
        </View>
      );
    case 'family-scrapbook':
      return (
        <View style={styles.body}>
          {!!desc && <Text style={styles.bodyText}>{desc}</Text>}
          {!!cfg.stickyNote && (
            <View style={[styles.stickyNote, { backgroundColor: accent + '20', borderColor: accent + '55' }]}>
              <Text style={styles.stickyText}>{cfg.stickyNote}</Text>
            </View>
          )}
          {!!cfg.closingNote && <Text style={[styles.closingNote, { color: accent }]}>{cfg.closingNote}</Text>}
        </View>
      );
    case 'minimal-gallery':
      return (
        <View style={styles.body}>
          {!!cfg.galleryIntro && <Text style={styles.lead}>{cfg.galleryIntro}</Text>}
          {!!desc && <Text style={styles.bodyText}>{desc}</Text>}
        </View>
      );
    case 'red-dot-journey':
      return (
        <View style={styles.body}>
          {!!cfg.journeyTitle && <Text style={[styles.journeyTitle, { color: accent }]}>{cfg.journeyTitle}</Text>}
          {!!cfg.journeyIntro && <Text style={styles.bodyText}>{cfg.journeyIntro}</Text>}
          {!!desc && <Text style={styles.bodyText}>{desc}</Text>}
          {!!cfg.footerTitle && (
            <View style={[styles.journeyFooter, { borderTopColor: accent }]}>
              <Text style={[styles.journeyFooterTitle, { color: accent }]}>{cfg.footerTitle}</Text>
              {!!cfg.footerText && <Text style={styles.bodyText}>{cfg.footerText}</Text>}
              {!!cfg.creators && <Text style={[styles.creators, { color: accent }]}>— {cfg.creators}</Text>}
            </View>
          )}
        </View>
      );
    default:
      return desc ? <View style={styles.body}><Text style={styles.bodyText}>{desc}</Text></View> : null;
  }
}

function Tag({ icon, label, color }: { icon: any; label: string; color: string }) {
  return (
    <View style={[styles.tag, { borderColor: color }]}>
      <Feather name={icon} size={11} color={color} />
      <Text style={[styles.tagText, { color }]}>{label}</Text>
    </View>
  );
}

function Milestones({ cfg, accent }: { cfg: Record<string, string>; accent: string }) {
  const raw = cfg.milestonesJson;
  if (!raw) return null;
  let items: Array<{ title?: string; subtitle?: string; description?: string; image?: string }> = [];
  try { items = JSON.parse(raw); } catch { return null; }
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <View style={styles.body}>
      <View style={[styles.accentLine, { backgroundColor: accent }]} />
      <Text style={[styles.sectionLabel, { color: accent }]}>MILESTONES</Text>
      {items.map((m, i) => (
        <View key={i} style={styles.milestone}>
          {!!m.image && <Image source={{ uri: m.image }} style={styles.milestoneImg} contentFit="cover" />}
          <View style={{ flex: 1 }}>
            {!!m.title && <Text style={styles.milestoneTitle}>{m.title}</Text>}
            {!!m.subtitle && <Text style={[styles.milestoneSubtitle, { color: accent }]}>{m.subtitle}</Text>}
            {!!m.description && <Text style={styles.bodyText}>{m.description}</Text>}
          </View>
        </View>
      ))}
    </View>
  );
}

function WishesSection({ occasionId, accent, cfg }: { occasionId: string; accent: string; cfg: Record<string, string> }) {
  const { isAdmin, token } = useAuth();
  const [wishes, setWishes] = useState<Array<{ id: string; name: string; message: string; created_at: string }>>([]);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try { setWishes(await Memories.listWishes(occasionId)); } catch {}
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [occasionId]);

  const submit = async () => {
    if (!name.trim() || !message.trim()) { setError('Add your name and a wish'); return; }
    setSubmitting(true); setError(null);
    try {
      await Memories.createWish(occasionId, name.trim(), message.trim());
      setName(''); setMessage('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await load();
    } catch (e: any) {
      setError(e?.message || 'Could not send wish');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally { setSubmitting(false); }
  };

  const remove = async (id: string) => {
    if (!token) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try { await Memories.deleteWish(id, token); setWishes((w) => w.filter((x) => x.id !== id)); } catch {}
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.body}>
        <View style={[styles.accentLine, { backgroundColor: accent }]} />
        <Text style={[styles.sectionLabel, { color: accent }]}>{(cfg.leaveWishLabel || 'A MESSAGE FOR THIS OCCASION').toUpperCase()}</Text>
        <Text style={styles.sectionTitle}>{cfg.leaveWishTitle || 'Leave a Wish'}</Text>
        <Text style={styles.bodyText}>Send a blessing or memory. It joins the memory wall below.</Text>

        <View style={[styles.wishCard, { borderColor: accent + '55' }]}>
          <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={Colors.onSurfaceTertiary} style={styles.wishInput} testID="wish-name" />
          <TextInput
            value={message} onChangeText={setMessage}
            placeholder="Write your wish or memory…"
            placeholderTextColor={Colors.onSurfaceTertiary}
            multiline
            style={[styles.wishInput, { minHeight: 80, textAlignVertical: 'top' }]}
            testID="wish-message"
          />
          {error ? <Text style={{ color: Colors.error, fontFamily: Fonts.text, marginBottom: 4 }}>{error}</Text> : null}
          <Pressable
            onPress={submit}
            disabled={submitting}
            style={({ pressed }) => [styles.wishBtn, { backgroundColor: accent }, submitting && { opacity: 0.6 }, pressed && { opacity: 0.8 }]}
            testID="wish-submit"
          >
            <Text style={styles.wishBtnText}>{submitting ? 'Sending…' : 'Send Wish'}</Text>
          </Pressable>
        </View>

        {wishes.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>{cfg.memoryWallTitle || 'Memory Wall'}</Text>
            {wishes.map((w) => (
              <View key={w.id} style={[styles.wishItem, { borderLeftColor: accent }]}>
                <View style={styles.wishHead}>
                  <Text style={styles.wishName}>{w.name}</Text>
                  {isAdmin && (
                    <Pressable onPress={() => remove(w.id)} hitSlop={10} testID={`wish-delete-${w.id}`}>
                      <Feather name="trash-2" size={14} color={Colors.error} />
                    </Pressable>
                  )}
                </View>
                <Text style={styles.wishMessage}>{w.message}</Text>
              </View>
            ))}
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  errorText: { color: Colors.error, fontFamily: Fonts.text },
  backFloat: { position: 'absolute', top: 56, left: Spacing.lg, zIndex: 10, padding: Spacing.sm },
  // Template badge
  tmplBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.pill, borderWidth: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, marginTop: Spacing.lg },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.pill, borderWidth: 1, backgroundColor: Colors.surface },
  editText: { fontFamily: Fonts.textMedium, fontSize: FontSize.xs, letterSpacing: 0.5 },
  // Milestones
  milestone: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md },
  milestoneImg: { width: 72, height: 72, borderRadius: Radius.md, backgroundColor: Colors.surfaceSecondary },
  milestoneTitle: { fontFamily: Fonts.display, fontSize: FontSize.lg, color: Colors.onSurface },
  milestoneSubtitle: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 1.5, marginTop: 2 },
  // Wishes
  wishCard: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.md, marginTop: Spacing.md, backgroundColor: Colors.surface, gap: Spacing.sm },
  wishInput: { padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, fontFamily: Fonts.text, color: Colors.onSurface, fontSize: FontSize.base },
  wishBtn: { paddingVertical: Spacing.md, borderRadius: Radius.md, alignItems: 'center' },
  wishBtnText: { color: '#fff', fontFamily: Fonts.textMedium, fontSize: FontSize.base, letterSpacing: 0.3 },
  wishItem: { borderLeftWidth: 3, paddingLeft: Spacing.md, paddingVertical: Spacing.sm, marginTop: Spacing.md, gap: 4 },
  wishHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wishName: { fontFamily: Fonts.textMedium, color: Colors.onSurface, fontSize: FontSize.base },
  wishMessage: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.base, lineHeight: 22 },
  tmplDot: { width: 8, height: 8, borderRadius: 4 },
  tmplLabel: { fontFamily: Fonts.textMedium, fontSize: 10, letterSpacing: 1.5 },
  // Hero (image)
  heroWrap: { width: '100%', height: W * 1.0, backgroundColor: Colors.surfaceSecondary, position: 'relative', marginTop: Spacing.md },
  hero: { width: '100%', height: '100%' },
  heroScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, top: '40%' },
  heroSafe: { position: 'absolute', top: 0, left: 0, right: 0 },
  backBtn: { marginLeft: Spacing.lg, marginTop: Spacing.sm, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(253,251,247,0.18)', alignItems: 'center', justifyContent: 'center' },
  heroBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl },
  heroKicker: { fontFamily: Fonts.text, letterSpacing: 2, fontSize: FontSize.xs },
  heroTitle: { fontFamily: Fonts.display, fontSize: FontSize['4xl'], color: Colors.onSurfaceInverse, marginTop: Spacing.sm, lineHeight: 44 },
  heroDate: { fontFamily: Fonts.text, color: Colors.onSurfaceInverse, marginTop: Spacing.sm, opacity: 0.85, fontSize: FontSize.base },
  // Hero (centered/invitation)
  heroKickerCenter: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 3 },
  heroTitleCenter: { fontFamily: Fonts.display, fontSize: FontSize['3xl'], color: Colors.onSurface, textAlign: 'center', marginVertical: Spacing.md, lineHeight: 38 },
  heroSubtleCenter: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.base, marginBottom: 4 },
  heroDateCenter: { fontFamily: Fonts.text, color: Colors.onSurfaceTertiary, fontSize: FontSize.sm, letterSpacing: 1.5 },
  heroBody: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, textAlign: 'center', marginTop: Spacing.md, lineHeight: 22 },
  heroFooterNote: { fontFamily: Fonts.text, fontSize: FontSize.xs, marginTop: Spacing.md, letterSpacing: 1.5 },
  // Body
  body: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, gap: Spacing.md },
  lead: { fontFamily: Fonts.text, fontSize: FontSize.lg, lineHeight: 26, color: Colors.onSurface },
  bodyText: { fontFamily: Fonts.text, fontSize: FontSize.base, lineHeight: 24, color: Colors.onSurfaceSecondary },
  sideNote: { borderLeftWidth: 3, paddingLeft: Spacing.md, paddingVertical: 4 },
  sideNoteText: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontStyle: 'italic', lineHeight: 22 },
  captionMuted: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2 },
  pullQuote: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface, paddingLeft: Spacing.md, borderLeftWidth: 3, lineHeight: 30 },
  pullQuoteCenter: { fontFamily: Fonts.display, fontSize: FontSize['2xl'], textAlign: 'center', marginVertical: Spacing.lg, lineHeight: 34 },
  dek: { fontFamily: Fonts.text, fontSize: FontSize.lg, color: Colors.onSurface, lineHeight: 26 },
  byline: { fontFamily: Fonts.textMedium, fontSize: FontSize.xs, letterSpacing: 2 },
  chapter: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg },
  chapterDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  chapterDotText: { color: '#fff', fontFamily: Fonts.textMedium, fontSize: FontSize.sm },
  chapterTitle: { fontFamily: Fonts.display, fontSize: FontSize.lg, color: Colors.onSurface, marginBottom: 4 },
  bigWord: { fontFamily: Fonts.display, fontSize: 72, lineHeight: 80 },
  memoryNote: { fontFamily: Fonts.display, fontSize: FontSize.lg, marginTop: Spacing.sm, lineHeight: 26 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, paddingHorizontal: Spacing.md, paddingVertical: 4, borderRadius: Radius.pill },
  tagText: { fontFamily: Fonts.textMedium, fontSize: FontSize.xs, letterSpacing: 0.4 },
  letter: { borderWidth: 1, borderColor: Colors.border, padding: Spacing.lg, borderRadius: Radius.lg, marginHorizontal: Spacing.lg, paddingHorizontal: Spacing.lg },
  letterTo: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface },
  letterText: { fontFamily: Fonts.text, fontSize: FontSize.base, color: Colors.onSurfaceSecondary, lineHeight: 24 },
  letterSign: { fontFamily: Fonts.displayItalic, fontSize: FontSize.lg, marginTop: Spacing.sm },
  stickyNote: { borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1 },
  stickyText: { fontFamily: Fonts.text, color: Colors.onSurface, lineHeight: 22 },
  closingNote: { fontFamily: Fonts.display, fontSize: FontSize.lg, fontStyle: 'italic', marginTop: Spacing.sm },
  journeyTitle: { fontFamily: Fonts.display, fontSize: FontSize['2xl'], lineHeight: 32 },
  journeyFooter: { borderTopWidth: 2, paddingTop: Spacing.lg, marginTop: Spacing.lg, alignItems: 'center', gap: Spacing.sm },
  journeyFooterTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, textAlign: 'center' },
  creators: { fontFamily: Fonts.displayItalic, fontSize: FontSize.base, textAlign: 'center', marginTop: 4 },
  // Albums
  section: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xxl, paddingBottom: Spacing.md },
  accentLine: { width: 32, height: 3, marginBottom: Spacing.sm },
  sectionLabel: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2 },
  sectionTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface, marginTop: Spacing.xs },
  albumGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.lg, gap: Spacing.md },
  albumCard: { width: (W - Spacing.lg * 2 - Spacing.md) / 2, borderRadius: Radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border, backgroundColor: Colors.surface },
  albumImg: { width: '100%', aspectRatio: 4 / 5, backgroundColor: Colors.surfaceSecondary },
  albumBody: { padding: Spacing.md },
  albumTitle: { fontFamily: Fonts.display, fontSize: FontSize.lg, color: Colors.onSurface, lineHeight: 22 },
  albumDate: { fontFamily: Fonts.text, fontSize: FontSize.xs, color: Colors.onSurfaceTertiary, marginTop: Spacing.xs },
  emptyBody: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary },
});
