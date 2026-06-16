import { useEffect, useRef, useState } from 'react';
import { Dimensions, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';

import { Colors, Fonts, FontSize, Spacing } from '@/src/theme';
import { Memories, Photo } from '@/src/api/client';
import { useAuth } from '@/src/auth/auth-context';

const { width: W, height: H } = Dimensions.get('window');

export default function PhotoViewer() {
  const { albumSlug, index } = useLocalSearchParams<{ albumSlug: string; index?: string }>();
  const { token, isAdmin } = useAuth();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [currentIndex, setCurrentIndex] = useState(Number(index) || 0);
  const [deleting, setDeleting] = useState(false);
  const ref = useRef<FlatList<Photo>>(null);

  useEffect(() => {
    (async () => {
      if (!albumSlug) return;
      try {
        const r = await Memories.album(String(albumSlug));
        setPhotos(r.photos);
      } catch {}
    })();
  }, [albumSlug]);

  useEffect(() => {
    if (photos.length && ref.current) {
      ref.current.scrollToIndex({ index: currentIndex, animated: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos.length]);

  const cur = photos[currentIndex];

  return (
    <View style={styles.screen} testID="photo-viewer">
      <FlatList
        ref={ref}
        data={photos}
        keyExtractor={(p) => p.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={currentIndex}
        getItemLayout={(_, i) => ({ length: W, offset: W * i, index: i })}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / W);
          setCurrentIndex(i);
        }}
        renderItem={({ item }) => (
          <View style={styles.page}>
            <Image
              source={{ uri: item.image_url }}
              style={{ width: W, height: H }}
              contentFit="contain"
              transition={300}
            />
          </View>
        )}
      />
      <LinearGradient
        colors={['rgba(0,0,0,0.55)', 'transparent']}
        style={styles.topScrim}
        pointerEvents="none"
      />
      <SafeAreaView style={styles.topBar} edges={['top']}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="photo-back">
          <Feather name="x" size={22} color="#fff" />
        </Pressable>
        <Text style={styles.counter}>{photos.length ? `${currentIndex + 1} / ${photos.length}` : ''}</Text>
        {isAdmin && cur ? (
          <Pressable
            onPress={async () => {
              if (!token || !cur || deleting) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
              setDeleting(true);
              try {
                await Memories.deletePhoto(cur.id, token);
                const newPhotos = photos.filter((p) => p.id !== cur.id);
                setPhotos(newPhotos);
                if (newPhotos.length === 0) {
                  router.back();
                } else {
                  setCurrentIndex((i) => Math.min(i, newPhotos.length - 1));
                }
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              } catch {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
              } finally { setDeleting(false); }
            }}
            style={styles.backBtn}
            testID="photo-delete"
          >
            <Feather name="trash-2" size={20} color={deleting ? '#aaa' : '#fff'} />
          </Pressable>
        ) : <View style={{ width: 40 }} />}
      </SafeAreaView>
      {!!cur?.caption && (
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.85)']}
          style={styles.bottomScrim}
          pointerEvents="none"
        />
      )}
      {!!cur?.caption && (
        <SafeAreaView style={styles.captionWrap} edges={['bottom']}>
          <Text style={styles.caption}>{cur.caption}</Text>
        </SafeAreaView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  page: { width: W, height: H, alignItems: 'center', justifyContent: 'center' },
  topScrim: { position: 'absolute', top: 0, left: 0, right: 0, height: 120 },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
  counter: { color: '#fff', fontFamily: Fonts.text, letterSpacing: 0.5 },
  bottomScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 180 },
  captionWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg },
  caption: { color: '#fff', fontFamily: Fonts.text, fontSize: FontSize.lg, lineHeight: 24, marginBottom: Spacing.md },
});
