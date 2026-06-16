import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Memories, TimelineGroup } from '@/src/api/client';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1557446772-0985ac892643?crop=entropy&cs=srgb&fm=jpg&w=900&q=80';

function formatDate(d: string | null) {
  if (!d) return '';
  try {
    const date = new Date(d);
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  } catch {
    return d;
  }
}

export default function TimelineScreen() {
  const [groups, setGroups] = useState<TimelineGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await Memories.timeline();
      setGroups(data);
    } catch (e: any) {
      setError(e?.message || 'Could not load timeline');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Flatten into single render list with year headers
  type Row = { kind: 'year'; year: string } | { kind: 'item'; item: TimelineGroup['items'][number] };
  const rows: Row[] = [];
  groups.forEach((g) => {
    rows.push({ kind: 'year', year: g.year });
    g.items.forEach((it) => rows.push({ kind: 'item', item: it }));
  });

  const onItemPress = (item: TimelineGroup['items'][number]) => {
    if (item.type === 'occasion') {
      router.push(`/occasion/${item.slug}`);
    } else {
      router.push(`/album/${item.slug}`);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="timeline-screen">
      <View style={styles.header}>
        <Text style={styles.kicker}>LIFE TIMELINE</Text>
        <Text style={styles.title}>Every chapter in order</Text>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={Colors.brandPrimary} /></View>
      ) : error ? (
        <View style={styles.center} testID="timeline-error">
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={() => { setLoading(true); load(); }} style={styles.retryBtn} testID="timeline-retry">
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : rows.length === 0 ? (
        <View style={styles.center} testID="timeline-empty">
          <Image source={{ uri: FALLBACK_IMG }} style={styles.emptyImg} contentFit="cover" />
          <Text style={styles.emptyTitle}>No chapters yet</Text>
          <Text style={styles.emptyBody}>Your timeline will appear as memories are added.</Text>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r, i) => (r.kind === 'year' ? `y-${r.year}` : `i-${r.item.id}-${i}`)}
          contentContainerStyle={{ paddingBottom: Spacing.xxxl }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); load(); }}
              tintColor={Colors.brandPrimary}
            />
          }
          renderItem={({ item }) => {
            if (item.kind === 'year') {
              return (
                <View style={styles.yearRow}>
                  <Text style={styles.yearText}>{item.year}</Text>
                  <View style={styles.yearLine} />
                </View>
              );
            }
            const it = item.item;
            return (
              <Pressable
                style={styles.card}
                onPress={() => onItemPress(it)}
                testID={`timeline-item-${it.slug}`}
              >
                <View style={styles.imgWrap}>
                  <Image
                    source={{ uri: it.cover_image_url || FALLBACK_IMG }}
                    style={styles.img}
                    contentFit="cover"
                    transition={300}
                  />
                  <View style={styles.badge}>
                    <Feather
                      name={it.type === 'occasion' ? 'calendar' : 'image'}
                      size={11}
                      color={Colors.onSurface}
                    />
                    <Text style={styles.badgeText}>{it.type === 'occasion' ? 'Occasion' : 'Album'}</Text>
                  </View>
                </View>
                <View style={styles.cardBody}>
                  {!!it.category && <Text style={styles.cat}>{it.category}</Text>}
                  <Text style={styles.cardTitle} numberOfLines={2}>{it.title}</Text>
                  {!!it.event_date && <Text style={styles.date}>{formatDate(it.event_date)}</Text>}
                  {!!it.description && (
                    <Text style={styles.desc} numberOfLines={2}>{it.description}</Text>
                  )}
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  kicker: {
    fontFamily: Fonts.text,
    fontSize: FontSize.xs,
    letterSpacing: 2,
    color: Colors.brandPrimary,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: FontSize['3xl'],
    color: Colors.onSurface,
    marginTop: Spacing.xs,
    lineHeight: 36,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  errorText: { color: Colors.error, fontFamily: Fonts.text, textAlign: 'center', marginBottom: Spacing.lg },
  retryBtn: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, backgroundColor: Colors.brandPrimary, borderRadius: Radius.md },
  retryText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium },
  emptyImg: { width: '100%', height: 200, borderRadius: Radius.lg, marginBottom: Spacing.xl },
  emptyTitle: { fontFamily: Fonts.display, fontSize: FontSize['2xl'], color: Colors.onSurface },
  emptyBody: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, marginTop: Spacing.sm, textAlign: 'center' },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  yearText: {
    fontFamily: Fonts.display,
    fontSize: FontSize['4xl'],
    color: Colors.onSurface,
  },
  yearLine: { flex: 1, height: 1, backgroundColor: Colors.border, marginLeft: Spacing.lg, marginBottom: 6 },
  card: {
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  imgWrap: { width: '100%', aspectRatio: 4 / 3, backgroundColor: Colors.surfaceSecondary },
  img: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: Spacing.md,
    left: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  badgeText: { fontFamily: Fonts.text, fontSize: FontSize.xs, color: Colors.onSurface, letterSpacing: 0.4 },
  cardBody: { padding: Spacing.lg },
  cat: {
    fontFamily: Fonts.text,
    fontSize: FontSize.xs,
    color: Colors.brandPrimary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: Spacing.xs,
  },
  cardTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface, lineHeight: 26 },
  date: { fontFamily: Fonts.text, fontSize: FontSize.sm, color: Colors.onSurfaceTertiary, marginTop: 4 },
  desc: { fontFamily: Fonts.text, fontSize: FontSize.base, color: Colors.onSurfaceSecondary, marginTop: Spacing.sm, lineHeight: 20 },
});
