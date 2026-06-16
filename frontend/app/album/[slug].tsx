import { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Album, Memories, Photo } from '@/src/api/client';
import { useAuth } from '@/src/auth/auth-context';

const W = Dimensions.get('window').width;
const COLS = 3;
const TILE = (W - Spacing.sm * (COLS + 1)) / COLS;

function formatDate(d: string | null) {
  if (!d) return '';
  try { return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); } catch { return d; }
}

export default function AlbumDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { isAdmin } = useAuth();
  const [album, setAlbum] = useState<Album | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!slug) return;
    try {
      setError(null);
      const r = await Memories.album(String(slug));
      setAlbum(r.album);
      setPhotos(r.photos);
    } catch (e: any) {
      setError(e?.message || 'Could not load album');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [slug]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="album-detail-screen">
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="album-back">
          <Feather name="arrow-left" size={20} color={Colors.onSurface} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.kicker} numberOfLines={1}>{album?.category?.toUpperCase() || 'ALBUM'}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.titleBlock}>
        <Text style={styles.title} numberOfLines={2} testID="album-title">{album?.title || ''}</Text>
        {!!album?.event_date && <Text style={styles.date}>{formatDate(album?.event_date || null)}</Text>}
        <Text style={styles.count}>{photos.length} {photos.length === 1 ? 'photo' : 'photos'}</Text>
        {!!album?.description && <Text style={styles.albumDesc}>{album.description}</Text>}
        {album && album.contribution_enabled !== false && (
          <Pressable
            style={styles.contributeBtn}
            onPress={async () => {
              Haptics.selectionAsync().catch(() => {});
              const base = process.env.EXPO_PUBLIC_BACKEND_URL || '';
              const url = `${base}/contribute/${album.slug}`;
              try { await Share.share({ message: `Add photos to "${album.title}":\n${url}` }); } catch {}
            }}
            testID="share-contribute"
          >
            <Feather name="share-2" size={14} color={Colors.brandPrimary} />
            <Text style={styles.contributeText}>Share guest upload link</Text>
          </Pressable>
        )}
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={Colors.brandPrimary} /></View>
      ) : error ? (
        <View style={styles.center}><Text style={styles.errorText}>{error}</Text></View>
      ) : photos.length === 0 ? (
        <View style={styles.center} testID="album-empty">
          <Feather name="image" size={40} color={Colors.onSurfaceTertiary} />
          <Text style={styles.emptyTitle}>No photos yet</Text>
          {isAdmin && (
            <Pressable
              onPress={() => album && router.push({ pathname: '/add-memory', params: { albumId: album.id, albumTitle: album.title } })}
              style={styles.addBtn}
              testID="add-photo-empty"
            >
              <Text style={styles.addBtnText}>Add Photo</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <FlatList
          data={photos}
          keyExtractor={(p) => p.id}
          numColumns={COLS}
          contentContainerStyle={{ padding: Spacing.sm, paddingBottom: Spacing.xxxl + 60 }}
          columnWrapperStyle={{ gap: Spacing.sm }}
          ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/photo-viewer', params: { albumSlug: String(slug), index: String(index) } })}
              style={styles.tile}
              testID={`photo-tile-${item.id}`}
            >
              <Image source={{ uri: item.image_url }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} />
            </Pressable>
          )}
        />
      )}

      {isAdmin && album && photos.length > 0 && (
        <Pressable
          onPress={() => router.push({ pathname: '/add-memory', params: { albumId: album.id, albumTitle: album.title } })}
          style={styles.fab}
          testID="add-photo-fab"
        >
          <Feather name="plus" size={22} color={Colors.onBrandPrimary} />
        </Pressable>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surfaceSecondary,
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  kicker: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.brandPrimary },
  titleBlock: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.lg },
  title: { fontFamily: Fonts.display, fontSize: FontSize['3xl'], color: Colors.onSurface, lineHeight: 36 },
  date: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, marginTop: 4 },
  count: { fontFamily: Fonts.text, color: Colors.onSurfaceTertiary, marginTop: Spacing.xs, fontSize: FontSize.sm },
  albumDesc: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.base, lineHeight: 22, marginTop: Spacing.md },
  contributeBtn: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.brandPrimary, marginTop: Spacing.md },
  contributeText: { color: Colors.brandPrimary, fontFamily: Fonts.textMedium, fontSize: FontSize.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  errorText: { color: Colors.error, fontFamily: Fonts.text },
  emptyTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface, marginTop: Spacing.md },
  tile: { width: TILE, height: TILE, borderRadius: Radius.md, overflow: 'hidden', backgroundColor: Colors.surfaceSecondary },
  addBtn: { marginTop: Spacing.lg, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, backgroundColor: Colors.brandPrimary, borderRadius: Radius.md },
  addBtnText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium },
  fab: {
    position: 'absolute', right: Spacing.lg, bottom: Spacing.xl,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.brandPrimary,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
});
