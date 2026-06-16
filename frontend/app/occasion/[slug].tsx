import { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Album, Memories, Occasion } from '@/src/api/client';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1557446772-0985ac892643?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80';

function formatDate(d: string | null) {
  if (!d) return '';
  try { return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); } catch { return d; }
}

const W = Dimensions.get('window').width;

export default function OccasionDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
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
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: Colors.surface }]}>
        <ActivityIndicator color={Colors.brandPrimary} />
      </View>
    );
  }
  if (error || !occ) {
    return (
      <SafeAreaView style={styles.screen}>
        <Pressable onPress={() => router.back()} style={styles.backFloat}>
          <Feather name="arrow-left" size={20} color={Colors.onSurface} />
        </Pressable>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error || 'Not found'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.screen} testID="occasion-detail-screen">
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxxl }}>
        <View style={styles.heroWrap}>
          <Image source={{ uri: occ.cover_image_url || FALLBACK_IMG }} style={styles.hero} contentFit="cover" transition={400} />
          <LinearGradient
            colors={['transparent', 'rgba(44,42,38,0.85)']}
            style={styles.heroScrim}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          />
          <SafeAreaView style={styles.heroSafe} edges={['top']}>
            <Pressable onPress={() => router.back()} style={styles.backBtn} testID="occasion-back">
              <Feather name="arrow-left" size={20} color={Colors.onSurfaceInverse} />
            </Pressable>
          </SafeAreaView>
          <View style={styles.heroBottom}>
            {!!occ.category && <Text style={styles.heroKicker}>{occ.category.toUpperCase()}</Text>}
            <Text style={styles.heroTitle} testID="occasion-title">{occ.title}</Text>
            {!!occ.event_date && <Text style={styles.heroDate}>{formatDate(occ.event_date)}</Text>}
          </View>
        </View>

        {!!occ.description && (
          <View style={styles.descBox}>
            <Text style={styles.desc}>{occ.description}</Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ALBUMS</Text>
          <Text style={styles.sectionTitle}>Photos from this occasion</Text>
        </View>

        {albums.length === 0 ? (
          <View style={[styles.center, { paddingVertical: Spacing.xl }]}>
            <Text style={styles.emptyBody}>No albums yet for this occasion.</Text>
          </View>
        ) : (
          <View style={styles.albumGrid}>
            {albums.map((a) => (
              <Pressable
                key={a.id}
                style={styles.albumCard}
                onPress={() => router.push(`/album/${a.slug}`)}
                testID={`occasion-album-${a.slug}`}
              >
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  errorText: { color: Colors.error, fontFamily: Fonts.text },
  heroWrap: { width: '100%', height: W * 1.05, backgroundColor: Colors.surfaceSecondary, position: 'relative' },
  hero: { width: '100%', height: '100%' },
  heroScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, top: '40%' },
  heroSafe: { position: 'absolute', top: 0, left: 0, right: 0 },
  backFloat: { position: 'absolute', top: 56, left: Spacing.lg, zIndex: 10, padding: Spacing.sm },
  backBtn: {
    marginLeft: Spacing.lg, marginTop: Spacing.sm,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(253,251,247,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroBottom: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl,
  },
  heroKicker: { fontFamily: Fonts.text, color: Colors.brandSecondary, letterSpacing: 2, fontSize: FontSize.xs },
  heroTitle: { fontFamily: Fonts.display, fontSize: FontSize['4xl'], color: Colors.onSurfaceInverse, marginTop: Spacing.sm, lineHeight: 44 },
  heroDate: { fontFamily: Fonts.text, color: Colors.onSurfaceInverse, marginTop: Spacing.sm, opacity: 0.85, fontSize: FontSize.base },
  descBox: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl },
  desc: { fontFamily: Fonts.text, fontSize: FontSize.lg, lineHeight: 26, color: Colors.onSurfaceSecondary },
  section: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xxl, paddingBottom: Spacing.md },
  sectionLabel: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.brandPrimary },
  sectionTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface, marginTop: Spacing.xs },
  albumGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.lg, gap: Spacing.md },
  albumCard: {
    width: (W - Spacing.lg * 2 - Spacing.md) / 2,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  albumImg: { width: '100%', aspectRatio: 4 / 5, backgroundColor: Colors.surfaceSecondary },
  albumBody: { padding: Spacing.md },
  albumTitle: { fontFamily: Fonts.display, fontSize: FontSize.lg, color: Colors.onSurface, lineHeight: 22 },
  albumDate: { fontFamily: Fonts.text, fontSize: FontSize.xs, color: Colors.onSurfaceTertiary, marginTop: Spacing.xs },
  emptyBody: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary },
});
