import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import ChipRow from '@/src/components/chip-row';
import { Category, Memories, Occasion } from '@/src/api/client';
import AdminFab from '@/src/components/admin-fab';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1584277899644-95e4e1273719?crop=entropy&cs=srgb&fm=jpg&w=900&q=80';

function formatDate(d: string | null) {
  if (!d) return '';
  try { return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); } catch { return d; }
}

export default function OccasionsScreen() {
  const [cats, setCats] = useState<Category[]>([]);
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCats = useCallback(async () => {
    try { setCats(await Memories.categories()); } catch {}
  }, []);

  const loadOccasions = useCallback(async (cat: string) => {
    try {
      setOccasions(await Memories.occasions(cat));
    } catch {}
  }, []);

  useEffect(() => { loadCats(); }, [loadCats]);
  useEffect(() => {
    setLoading(true);
    const c = cats.find((x) => x.slug === selectedCat);
    loadOccasions(c ? c.name : 'all').finally(() => setLoading(false));
  }, [selectedCat, cats, loadOccasions]);

  const chipItems = useMemo(
    () => [{ id: 'all', label: 'All' }, ...cats.map((c) => ({ id: c.slug, label: c.name }))],
    [cats]
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="occasions-screen">
      <View style={styles.header}>
        <Text style={styles.kicker}>OCCASIONS</Text>
        <Text style={styles.title}>Moments that mattered</Text>
      </View>

      <ChipRow items={chipItems} selected={selectedCat} onSelect={setSelectedCat} testIDPrefix="occasions-chip" />

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={Colors.brandPrimary} /></View>
      ) : occasions.length === 0 ? (
        <View style={styles.center} testID="occasions-empty">
          <Text style={styles.emptyTitle}>No occasions yet</Text>
          <Text style={styles.emptyBody}>Try another category.</Text>
        </View>
      ) : (
        <FlatList
          data={occasions}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ paddingTop: Spacing.md, paddingBottom: Spacing.xxxl }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                const c = cats.find((x) => x.slug === selectedCat);
                await loadOccasions(c ? c.name : 'all');
                setRefreshing(false);
              }}
              tintColor={Colors.brandPrimary}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => router.push(`/occasion/${item.slug}`)}
              testID={`occasion-card-${item.slug}`}
            >
              <Image
                source={{ uri: item.cover_image_url || FALLBACK_IMG }}
                style={styles.img}
                contentFit="cover"
                transition={300}
              />
              <View style={styles.cardBody}>
                {!!item.category && <Text style={styles.cat}>{item.category}</Text>}
                <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                {!!item.event_date && <Text style={styles.date}>{formatDate(item.event_date)}</Text>}
                {!!item.description && (
                  <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>
                )}
              </View>
            </Pressable>
          )}
        />
      )}
      <AdminFab />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  header: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.md },
  kicker: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.brandPrimary, textTransform: 'uppercase' },
  title: { fontFamily: Fonts.display, fontSize: FontSize['3xl'], color: Colors.onSurface, marginTop: Spacing.xs, lineHeight: 36 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  emptyTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface },
  emptyBody: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, marginTop: Spacing.sm },
  card: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  img: { width: '100%', aspectRatio: 16 / 10, backgroundColor: Colors.surfaceSecondary },
  cardBody: { padding: Spacing.lg },
  cat: { fontFamily: Fonts.text, fontSize: FontSize.xs, color: Colors.brandPrimary, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: Spacing.xs },
  cardTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface, lineHeight: 26 },
  date: { fontFamily: Fonts.text, fontSize: FontSize.sm, color: Colors.onSurfaceTertiary, marginTop: 4 },
  desc: { fontFamily: Fonts.text, fontSize: FontSize.base, color: Colors.onSurfaceSecondary, marginTop: Spacing.sm, lineHeight: 20 },
});
