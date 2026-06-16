import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Memories, Photo } from '@/src/api/client';
import { useAuth } from '@/src/auth/auth-context';

export default function PendingScreen() {
  const { token } = useAuth();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [working, setWorking] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) { setLoading(false); return; }
    try { setPhotos(await Memories.pendingPhotos(token)); } catch {} finally {
      setLoading(false); setRefreshing(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const review = async (id: string, s: 'approved' | 'rejected') => {
    if (!token) return;
    setWorking(id);
    setStatus(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await Memories.reviewPhoto(id, s, token);
      setPhotos((cur) => cur.filter((p) => p.id !== id));
      setStatus(s === 'approved' ? 'Photo approved.' : 'Photo rejected.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e: any) {
      setStatus(e?.message || 'Failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setWorking(null);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="pending-screen">
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="pending-back">
          <Feather name="arrow-left" size={20} color={Colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Pending Uploads</Text>
        <View style={{ width: 40 }} />
      </View>
      <Text style={styles.sub}>Review what guests have contributed.</Text>
      {status ? <Text style={styles.status}>{status}</Text> : null}

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={Colors.brandPrimary} /></View>
      ) : photos.length === 0 ? (
        <View style={styles.center}>
          <Feather name="check-circle" size={42} color={Colors.success} />
          <Text style={styles.emptyTitle}>Inbox zero</Text>
          <Text style={styles.emptyBody}>No guest uploads are waiting.</Text>
        </View>
      ) : (
        <FlatList
          data={photos}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.brandPrimary} />}
          renderItem={({ item }) => (
            <View style={styles.card} testID={`pending-card-${item.id}`}>
              <Image source={{ uri: item.image_url }} style={styles.photo} contentFit="cover" transition={300} />
              <View style={{ padding: Spacing.lg }}>
                {!!item.album_title && (
                  <Text style={styles.albumLink}>
                    <Feather name="image" size={11} />  {item.album_title}
                  </Text>
                )}
                {!!item.caption && <Text style={styles.caption}>{item.caption}</Text>}
                <Text style={styles.uploader}>{item.uploaded_by ? `From ${item.uploaded_by}` : 'Guest'}</Text>
                <View style={styles.actions}>
                  <Pressable
                    style={[styles.btn, styles.btnApprove, working === item.id && { opacity: 0.5 }]}
                    disabled={working === item.id}
                    onPress={() => review(item.id, 'approved')}
                    testID={`approve-${item.id}`}
                  >
                    <Feather name="check" size={14} color={Colors.onBrandPrimary} />
                    <Text style={styles.btnApproveText}>Approve</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.btn, styles.btnReject, working === item.id && { opacity: 0.5 }]}
                    disabled={working === item.id}
                    onPress={() => review(item.id, 'rejected')}
                    testID={`reject-${item.id}`}
                  >
                    <Feather name="x" size={14} color={Colors.error} />
                    <Text style={styles.btnRejectText}>Reject</Text>
                  </Pressable>
                </View>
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
  status: { fontFamily: Fonts.text, color: Colors.success, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  emptyTitle: { fontFamily: Fonts.display, fontSize: FontSize.xl, color: Colors.onSurface, marginTop: Spacing.md },
  emptyBody: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, marginTop: 4 },
  card: { borderRadius: Radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border, backgroundColor: Colors.surface },
  photo: { width: '100%', aspectRatio: 4 / 3, backgroundColor: Colors.surfaceSecondary },
  albumLink: { fontFamily: Fonts.text, color: Colors.brandPrimary, fontSize: FontSize.sm, letterSpacing: 0.4, marginBottom: 4 },
  caption: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.base, lineHeight: 22, marginVertical: 4 },
  uploader: { fontFamily: Fonts.text, color: Colors.onSurfaceTertiary, fontSize: FontSize.xs, letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 6 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg },
  btn: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderRadius: Radius.md, borderWidth: 1 },
  btnApprove: { backgroundColor: Colors.brandPrimary, borderColor: Colors.brandPrimary },
  btnApproveText: { color: Colors.onBrandPrimary, fontFamily: Fonts.textMedium },
  btnReject: { borderColor: Colors.error, backgroundColor: Colors.surface },
  btnRejectText: { color: Colors.error, fontFamily: Fonts.textMedium },
});
