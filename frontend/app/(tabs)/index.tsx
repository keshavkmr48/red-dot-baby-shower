import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Album, Memories, Occasion, TimelineGroup } from '@/src/api/client';
import AdminFab from '@/src/components/admin-fab';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1557446772-0985ac892643?crop=entropy&cs=srgb&fm=jpg&w=900&q=80';

function formatDate(d: string | null) {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  } catch { return d; }
}

export default function TimelineScreen() {
  const [groups, setGroups] = useState<TimelineGroup[]>([]);
  const [stats, setStats] = useState<{ occasions: number; albums: number } | null>(null);
  const [featured, setFeatured] = useState<Occasion | null>(null);
  const [recentAlbums, setRecentAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [tl, s, f, albums] = await Promise.all([
        Memories.timeline(),
        Memories.publicStats().catch(() => null),
        Memories.featuredOccasion().catch(() => null),
        Memories.albums().catch(() => []),
      ]);
      setGroups(tl);
      setStats(s);
      setFeatured(f);
      setRecentAlbums(albums.slice(0, 6));
    } catch (e: any) {
      setError(e?.message || 'Could not load');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  type Row =
    | { kind: 'hero' }
    | { kind: 'stats' }
    | { kind: 'featured' }
    | { kind: 'timeline-header' }
    | { kind: 'year'; year: string }
    | { kind: 'item'; item: TimelineGroup['items'][number] }
    | { kind: 'recent-header' }
    | { kind: 'recent'; items: Album[] };

  const rows: Row[] = [{ kind: 'hero' }];
  if (stats) rows.push({ kind: 'stats' });
  if (featured) rows.push({ kind: 'featured' });
  if (groups.length > 0) rows.push({ kind: 'timeline-header' });
  groups.forEach((g) => {
    rows.push({ kind: 'year', year: g.year });
    g.items.forEach((it) => rows.push({ kind: 'item', item: it }));
  });
  if (recentAlbums.length > 0) {
    rows.push({ kind: 'recent-header' });
    rows.push({ kind: 'recent', items: recentAlbums });
  }

  const onItemPress = (item: TimelineGroup['items'][number]) => {
    if (item.type === 'occasion') router.push(`/occasion/${item.slug}`);
    else router.push(`/album/${item.slug}`);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="timeline-screen">
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={Colors.brandPrimary} /></View>
      ) : error ? (
        <View style={styles.center} testID="timeline-error">
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={() => { setLoading(true); load(); }} style={styles.retryBtn} testID="timeline-retry">
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r, i) => (r as any).year || (r as any).kind + i + ((r as any).item?.id || '')}
          contentContainerStyle={{ paddingBottom: Spacing.xxxl }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.brandPrimary} />}
          renderItem={({ item }) => {
            if (item.kind === 'hero') {
              return (
                <View style={styles.hero}>
                  <Text style={styles.kicker}>MEMORIES, GATHERED PROPERLY</Text>
                  <Text style={styles.heroTitle}>A home for every occasion, album, and little story.</Text>
                  <Text style={styles.heroSub}>
                    Keep dedicated event pages separate, build reusable albums, and give each memory a place that&apos;s easy to find again.
                  </Text>
                </View>
              );
            }
            if (item.kind === 'stats' && stats) {
              return (
                <View style={styles.statsRow}>
                  <View style={styles.statCell}>
                    <Text style={styles.statNum}>{stats.occasions}</Text>
                    <Text style={styles.statLabel}>Occasions{'\n'}indexed</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCell}>
                    <Text style={styles.statNum}>{stats.albums}</Text>
                    <Text style={styles.statLabel}>Dynamic{'\n'}albums</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCell}>
                    <Text style={styles.statNum}>1</Text>
                    <Text style={styles.statLabel}>Custom{'\n'}page</Text>
                  </View>
                </View>
              );
            }
            if (item.kind === 'featured' && featured) {
              return (
                <Pressable style={styles.featuredCard} onPress={() => router.push(`/occasion/${featured.slug}`)} testID="featured-card">
                  <Image source={{ uri: featured.cover_image_url || FALLBACK_IMG }} style={styles.featuredImg} contentFit="cover" />
                  <LinearGradient colors={['transparent', 'rgba(44,42,38,0.85)']} style={styles.featuredScrim} />
                  <View style={styles.featuredBody}>
                    <Text style={styles.featuredKicker}>FIRST DEDICATED PAGE</Text>
                    <Text style={styles.featuredTitle}>{featured.title}</Text>
                    <Text style={styles.featuredCta}>Open Dedicated Page  →</Text>
                  </View>
                </Pressable>
              );
            }
            if (item.kind === 'timeline-header') {
              return (
                <View style={styles.sectionHead}>
                  <Text style={styles.kicker}>LIFE TIMELINE</Text>
                  <Text style={styles.sectionTitle}>Every chapter in order</Text>
                </View>
              );
            }
            if (item.kind === 'year') {
              return (
                <View style={styles.yearRow}>
                  <Text style={styles.yearText}>{item.year}</Text>
                  <View style={styles.yearLine} />
                </View>
              );
            }
            if (item.kind === 'item') {
              const it = item.item;
              return (
                <Pressable style={styles.card} onPress={() => onItemPress(it)} testID={`timeline-item-${it.slug}`}>
                  <View style={styles.imgWrap}>
                    <Image source={{ uri: it.cover_image_url || FALLBACK_IMG }} style={styles.img} contentFit="cover" transition={300} />
                    <View style={styles.badge}>
                      <Feather name={it.type === 'occasion' ? 'calendar' : 'image'} size={11} color={Colors.onSurface} />
                      <Text style={styles.badgeText}>{it.is_featured ? 'Dedicated Page' : it.type === 'occasion' ? 'Occasion' : 'Album'}</Text>
                    </View>
                  </View>
                  <View style={styles.cardBody}>
                    {!!it.category && <Text style={styles.cat}>{it.category}</Text>}
                    <Text style={styles.cardTitle} numberOfLines={2}>{it.title}</Text>
                    {!!it.event_date && <Text style={styles.date}>{formatDate(it.event_date)}</Text>}
                    {!!it.description && <Text style={styles.desc} numberOfLines={2}>{it.description}</Text>}
                  </View>
                </Pressable>
              );
            }
            if (item.kind === 'recent-header') {
              return (
                <View style={[styles.sectionHead, { marginTop: Spacing.xl }]}>
                  <Text style={styles.kicker}>RECENTLY ADDED</Text>
                  <Text style={styles.sectionTitle}>Albums</Text>
                </View>
              );
            }
            if (item.kind === 'recent') {
              return (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentRow}>
                  {item.items.map((a) => (
                    <Pressable key={a.id} style={styles.recentCard} onPress={() => router.push(`/album/${a.slug}`)} testID={`recent-album-${a.slug}`}>
                      <Image source={{ uri: a.cover_photo_url || FALLBACK_IMG }} style={styles.recentImg} contentFit="cover" />
                      <View style={{ padding: Spacing.md }}>
                        <Text style={styles.recentCat}>{(a.category || 'Album').toUpperCase()}</Text>
                        <Text style={styles.recentTitle} numberOfLines={2}>{a.title}</Text>
                        <Text style={styles.recentDate}>{formatDate(a.event_date)}</Text>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              );
            }
            return null;
          }}
        />
      )}
      <AdminFab />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  errorText: { color: Colors.error, fontFamily: Fonts.text, textAlign: 'center', marginBottom: Spacing.lg },
  retryBtn: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, backgroundColor: Colors.brandPrimary, borderRadius: Radius.md },
  retryText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium },
  hero: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.lg },
  kicker: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.brandPrimary, textTransform: 'uppercase' },
  heroTitle: { fontFamily: Fonts.display, fontSize: FontSize['3xl'], color: Colors.onSurface, marginTop: Spacing.sm, lineHeight: 38 },
  heroSub: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, marginTop: Spacing.md, lineHeight: 22, fontSize: FontSize.base },
  statsRow: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statCell: { alignItems: 'center', flex: 1, paddingVertical: Spacing.xs },
  statDivider: { width: StyleSheet.hairlineWidth, height: 38, backgroundColor: Colors.borderStrong },
  statNum: { fontFamily: Fonts.display, fontSize: FontSize['3xl'], color: Colors.onSurface },
  statLabel: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.xs, marginTop: 2, textAlign: 'center', letterSpacing: 0.4 },
  featuredCard: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.xl,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    aspectRatio: 16 / 11,
    position: 'relative',
  },
  featuredImg: { width: '100%', height: '100%', position: 'absolute' },
  featuredScrim: { ...StyleSheet.absoluteFillObject, top: '35%' },
  featuredBody: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.lg },
  featuredKicker: { color: Colors.brandSecondary, fontSize: FontSize.xs, fontFamily: Fonts.text, letterSpacing: 2 },
  featuredTitle: { color: Colors.onSurfaceInverse, fontFamily: Fonts.display, fontSize: FontSize['2xl'], marginTop: Spacing.xs, lineHeight: 30 },
  featuredCta: { color: Colors.onSurfaceInverse, fontFamily: Fonts.textMedium, fontSize: FontSize.sm, marginTop: Spacing.sm, opacity: 0.92 },
  sectionHead: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xxl, paddingBottom: Spacing.sm },
  sectionTitle: { fontFamily: Fonts.display, fontSize: FontSize['2xl'], color: Colors.onSurface, marginTop: Spacing.xs },
  yearRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.md },
  yearText: { fontFamily: Fonts.display, fontSize: FontSize['4xl'], color: Colors.onSurface },
  yearLine: { flex: 1, height: 1, backgroundColor: Colors.border, marginLeft: Spacing.lg, marginBottom: 6 },
  card: {
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  imgWrap: { width: '100%', aspectRatio: 4 / 3, backgroundColor: Colors.surfaceSecondary },
  img: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute', top: Spacing.md, left: Spacing.md,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.surface, paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: Radius.pill,
  },
  badgeText: { fontFamily: Fonts.text, fontSize: FontSize.xs, color: Colors.onSurface, letterSpacing: 0.4 },
  cardBody: { padding: Spacing.lg },
  cat: { fontFamily: Fonts.text, fontSize: FontSize.xs, color: Colors.brandPrimary, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: Spacing.xs },
  cardTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface, lineHeight: 26 },
  date: { fontFamily: Fonts.text, fontSize: FontSize.sm, color: Colors.onSurfaceTertiary, marginTop: 4 },
  desc: { fontFamily: Fonts.text, fontSize: FontSize.base, color: Colors.onSurfaceSecondary, marginTop: Spacing.sm, lineHeight: 20 },
  recentRow: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, paddingBottom: Spacing.lg, gap: Spacing.md },
  recentCard: { width: 220, borderRadius: Radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border, backgroundColor: Colors.surface },
  recentImg: { width: '100%', aspectRatio: 4 / 3, backgroundColor: Colors.surfaceSecondary },
  recentCat: { fontFamily: Fonts.text, fontSize: FontSize.xs, color: Colors.brandPrimary, letterSpacing: 1.5 },
  recentTitle: { fontFamily: Fonts.display, fontSize: FontSize.lg, color: Colors.onSurface, marginTop: 4, lineHeight: 22 },
  recentDate: { fontFamily: Fonts.text, color: Colors.onSurfaceTertiary, fontSize: FontSize.xs, marginTop: 2 },
});
