import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, RefreshControl, Share, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Album, Memories } from '@/src/api/client';
import { useAuth } from '@/src/auth/auth-context';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1712517338015-310a3ef1152e?crop=entropy&cs=srgb&fm=jpg&w=900&q=80';
const ORDER: Array<'public' | 'draft' | 'hidden'> = ['public', 'draft', 'hidden'];

export default function ManageAlbumsScreen() {
  const { token } = useAuth();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [working, setWorking] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setAlbums(await Memories.albums(undefined, true));
    } catch {} finally {
      setLoading(false); setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const nextVisibility = (v?: string): 'public' | 'draft' | 'hidden' => {
    const cur = (v as any) || 'public';
    return ORDER[(ORDER.indexOf(cur) + 1) % ORDER.length];
  };

  const cycleVisibility = async (a: Album) => {
    if (!token) return;
    setWorking(a.id);
    Haptics.selectionAsync().catch(() => {});
    const next = nextVisibility(a.visibility);
    try {
      const updated = await Memories.patchAlbum(a.id, { visibility: next }, token);
      setAlbums((cur) => cur.map((x) => (x.id === a.id ? { ...x, ...updated } : x)));
    } catch {} finally { setWorking(null); }
  };

  const shareGuestLink = async (a: Album) => {
    const base = process.env.EXPO_PUBLIC_BACKEND_URL || '';
    const url = `${base}/contribute/${a.slug}`;
    try {
      await Share.share({ message: `Add photos to "${a.title}":\n${url}` });
    } catch {}
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="manage-albums-screen">
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="manage-back">
          <Feather name="arrow-left" size={20} color={Colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Manage Albums</Text>
        <View style={{ width: 40 }} />
      </View>
      <Text style={styles.sub}>Tap visibility to cycle public · draft · hidden.</Text>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={Colors.brandPrimary} /></View>
      ) : (
        <FlatList
          data={albums}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{ padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.brandPrimary} />}
          renderItem={({ item }) => (
            <View style={styles.card} testID={`manage-album-${item.slug}`}>
              <Pressable onPress={() => router.push(`/album/${item.slug}`)} style={styles.row}>
                <Image source={{ uri: item.cover_photo_url || FALLBACK_IMG }} style={styles.thumb} contentFit="cover" />
                <View style={{ flex: 1, marginLeft: Spacing.md }}>
                  <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.cardSub}>{item.category || 'Album'}{item.event_date ? ` · ${item.event_date}` : ''}</Text>
                  <Text style={styles.cardMeta}>{item.photo_count ?? 0} photos</Text>
                </View>
              </Pressable>
              <View style={styles.actions}>
                <Pressable
                  style={[styles.pill, item.visibility === 'public' ? styles.pillPublic : item.visibility === 'draft' ? styles.pillDraft : styles.pillHidden, working === item.id && { opacity: 0.5 }]}
                  disabled={working === item.id}
                  onPress={() => cycleVisibility(item)}
                  testID={`visibility-${item.slug}`}
                >
                  <Feather
                    name={item.visibility === 'public' ? 'eye' : item.visibility === 'draft' ? 'edit-3' : 'eye-off'}
                    size={12}
                    color={item.visibility === 'public' ? Colors.success : item.visibility === 'draft' ? Colors.warning : Colors.onSurfaceTertiary}
                  />
                  <Text style={styles.pillText}>{(item.visibility || 'public').toUpperCase()}</Text>
                </Pressable>
                {item.contribution_enabled !== false && (
                  <Pressable style={styles.shareBtn} onPress={() => shareGuestLink(item)} testID={`share-${item.slug}`}>
                    <Feather name="share-2" size={14} color={Colors.brandPrimary} />
                    <Text style={styles.shareText}>Share guest link</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surfaceSecondary },
  headerTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface },
  sub: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, paddingHorizontal: Spacing.xl, marginBottom: Spacing.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  card: { backgroundColor: Colors.surfaceSecondary, borderRadius: Radius.lg, padding: Spacing.md, gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 72, height: 72, borderRadius: Radius.md, backgroundColor: Colors.surfaceTertiary },
  cardTitle: { fontFamily: Fonts.display, fontSize: FontSize.lg, color: Colors.onSurface, lineHeight: 22 },
  cardSub: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.sm, marginTop: 2 },
  cardMeta: { fontFamily: Fonts.text, color: Colors.onSurfaceTertiary, fontSize: FontSize.xs, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.pill, borderWidth: 1 },
  pillPublic: { borderColor: Colors.success, backgroundColor: Colors.surface },
  pillDraft: { borderColor: Colors.warning, backgroundColor: Colors.surface },
  pillHidden: { borderColor: Colors.border, backgroundColor: Colors.surface },
  pillText: { fontFamily: Fonts.textMedium, fontSize: FontSize.xs, letterSpacing: 1, color: Colors.onSurface },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.brandPrimary, backgroundColor: Colors.surface },
  shareText: { color: Colors.brandPrimary, fontFamily: Fonts.textMedium, fontSize: FontSize.xs },
});
