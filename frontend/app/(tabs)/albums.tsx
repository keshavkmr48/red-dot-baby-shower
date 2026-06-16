import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import ChipRow from '@/src/components/chip-row';
import { Album, Category, Memories } from '@/src/api/client';
import AdminFab from '@/src/components/admin-fab';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1712517338015-310a3ef1152e?crop=entropy&cs=srgb&fm=jpg&w=900&q=80';

const SPACING_OUTER = Spacing.lg;
const SPACING_GAP = Spacing.md;
const CARD_W = (Dimensions.get('window').width - SPACING_OUTER * 2 - SPACING_GAP) / 2;

export default function AlbumsScreen() {
  const [cats, setCats] = useState<Category[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCats = useCallback(async () => {
    try { setCats(await Memories.categories()); } catch {}
  }, []);

  const loadAlbums = useCallback(async (cat: string) => {
    try { setAlbums(await Memories.albums(cat)); } catch {}
  }, []);

  useEffect(() => { loadCats(); }, [loadCats]);
  useEffect(() => {
    setLoading(true);
    const c = cats.find((x) => x.slug === selectedCat);
    loadAlbums(c ? c.name : 'all').finally(() => setLoading(false));
  }, [selectedCat, cats, loadAlbums]);

  const chipItems = useMemo(
    () => [{ id: 'all', label: 'All' }, ...cats.map((c) => ({ id: c.slug, label: c.name }))],
    [cats]
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="albums-screen">
      <View style={styles.header}>
        <Text style={styles.kicker}>ALBUMS</Text>
        <Text style={styles.title}>Photo collections</Text>
      </View>

      <ChipRow items={chipItems} selected={selectedCat} onSelect={setSelectedCat} testIDPrefix="albums-chip" />

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={Colors.brandPrimary} /></View>
      ) : albums.length === 0 ? (
        <View style={styles.center} testID="albums-empty">
          <Text style={styles.emptyTitle}>No albums yet</Text>
          <Text style={styles.emptyBody}>Try another category.</Text>
        </View>
      ) : (
        <FlatList
          data={albums}
          keyExtractor={(a) => a.id}
          numColumns={2}
          columnWrapperStyle={{ paddingHorizontal: SPACING_OUTER, gap: SPACING_GAP }}
          contentContainerStyle={{ paddingTop: Spacing.md, paddingBottom: Spacing.xxxl, gap: SPACING_GAP }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                const c = cats.find((x) => x.slug === selectedCat);
                await loadAlbums(c ? c.name : 'all');
                setRefreshing(false);
              }}
              tintColor={Colors.brandPrimary}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              style={[styles.card, { width: CARD_W }]}
              onPress={() => router.push(`/album/${item.slug}`)}
              testID={`album-card-${item.slug}`}
            >
              <Image
                source={{ uri: item.cover_photo_url || FALLBACK_IMG }}
                style={styles.img}
                contentFit="cover"
                transition={300}
              />
              <View style={styles.body}>
                <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {item.photo_count ?? 0} {item.photo_count === 1 ? 'photo' : 'photos'}
                  {item.category ? `  ·  ${item.category}` : ''}
                </Text>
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
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  img: { width: '100%', aspectRatio: 4 / 5, backgroundColor: Colors.surfaceSecondary },
  body: { padding: Spacing.md },
  cardTitle: { fontFamily: Fonts.display, fontSize: FontSize.lg, color: Colors.onSurface, lineHeight: 22 },
  meta: { fontFamily: Fonts.text, fontSize: FontSize.xs, color: Colors.onSurfaceTertiary, marginTop: Spacing.xs, letterSpacing: 0.3 },
});
