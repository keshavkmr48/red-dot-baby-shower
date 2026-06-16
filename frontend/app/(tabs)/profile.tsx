import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { useAuth } from '@/src/auth/auth-context';
import { DashboardStats, Memories } from '@/src/api/client';

export default function ProfileScreen() {
  const { isAdmin, token, signOut } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) { setLoading(false); return; }
    try {
      setStats(await Memories.dashboard(token));
    } catch {} finally { setLoading(false); }
  }, [token]);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onSignOut = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    await signOut();
    router.replace('/passcode');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="profile-screen">
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxxl }}>
        <View style={styles.header}>
          <Text style={styles.kicker}>FAMILY ARCHIVE</Text>
          <Text style={styles.title}>Little Chapters</Text>
          <Text style={styles.subtitle}>A home for every occasion, album, caption, and little story.</Text>
        </View>

        {/* Dashboard */}
        <Text style={styles.sectionLabel}>DASHBOARD</Text>
        {loading ? (
          <View style={[styles.card, { paddingVertical: Spacing.xl, alignItems: 'center' }]}>
            <ActivityIndicator color={Colors.brandPrimary} />
          </View>
        ) : stats ? (
          <View style={styles.grid}>
            {[
              { label: 'Public albums', value: stats.public_albums, icon: 'image' },
              { label: 'Draft albums', value: stats.draft_albums, icon: 'file' },
              { label: 'Hidden albums', value: stats.hidden_albums, icon: 'eye-off' },
              { label: 'Public occasions', value: stats.public_occasions, icon: 'calendar' },
              { label: 'Pending uploads', value: stats.pending_photos, icon: 'inbox' },
              { label: 'Approved photos', value: stats.approved_photos, icon: 'check-circle' },
              { label: 'Guest uploads', value: stats.guest_photos, icon: 'users' },
              { label: 'Total photos', value: stats.total_photos, icon: 'layers' },
            ].map((c) => (
              <View key={c.label} style={styles.statCard} testID={`stat-${c.label.replace(/\s+/g,'-').toLowerCase()}`}>
                <Feather name={c.icon as any} size={14} color={Colors.brandPrimary} />
                <Text style={styles.statNum}>{c.value}</Text>
                <Text style={styles.statLabel}>{c.label}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Admin actions */}
        {isAdmin && (
          <>
            <Text style={styles.sectionLabel}>CURATE</Text>
            <View style={styles.card}>
              <Pressable style={styles.row} onPress={() => router.push('/create-occasion')} testID="action-create-occasion">
                <View style={styles.iconCircle}><Feather name="calendar" size={18} color={Colors.brandPrimary} /></View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>New Occasion</Text>
                  <Text style={styles.rowBody}>Add an event with a category and date.</Text>
                </View>
                <Feather name="chevron-right" size={18} color={Colors.onSurfaceTertiary} />
              </Pressable>
              <View style={styles.divider} />
              <Pressable style={styles.row} onPress={() => router.push('/create-album')} testID="action-create-album">
                <View style={styles.iconCircle}><Feather name="plus-square" size={18} color={Colors.brandPrimary} /></View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>New Album</Text>
                  <Text style={styles.rowBody}>Group photos by event or theme.</Text>
                </View>
                <Feather name="chevron-right" size={18} color={Colors.onSurfaceTertiary} />
              </Pressable>
              <View style={styles.divider} />
              <Pressable style={styles.row} onPress={() => router.push('/pending')} testID="action-pending">
                <View style={styles.iconCircle}><Feather name="inbox" size={18} color={Colors.brandPrimary} /></View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>Pending Uploads</Text>
                  <Text style={styles.rowBody}>{stats?.pending_photos ? `${stats.pending_photos} waiting for review` : 'No guest uploads waiting'}</Text>
                </View>
                <Feather name="chevron-right" size={18} color={Colors.onSurfaceTertiary} />
              </Pressable>
              <View style={styles.divider} />
              <Pressable style={styles.row} onPress={() => router.push('/manage-albums')} testID="action-manage-albums">
                <View style={styles.iconCircle}><Feather name="settings" size={18} color={Colors.brandPrimary} /></View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>Manage Albums</Text>
                  <Text style={styles.rowBody}>Toggle visibility, share guest links.</Text>
                </View>
                <Feather name="chevron-right" size={18} color={Colors.onSurfaceTertiary} />
              </Pressable>
            </View>
          </>
        )}

        <Text style={styles.sectionLabel}>BROWSE</Text>
        <View style={styles.card}>
          <Pressable style={styles.row} onPress={() => router.push('/(tabs)/occasions')} testID="action-browse-occasions">
            <View style={styles.iconCircle}><Feather name="book-open" size={18} color={Colors.brandPrimary} /></View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Occasions</Text>
              <Text style={styles.rowBody}>Filter by life event.</Text>
            </View>
            <Feather name="chevron-right" size={18} color={Colors.onSurfaceTertiary} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable style={styles.row} onPress={() => router.push('/(tabs)/albums')} testID="action-browse-albums">
            <View style={styles.iconCircle}><Feather name="image" size={18} color={Colors.brandPrimary} /></View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Albums</Text>
              <Text style={styles.rowBody}>Open photo collections.</Text>
            </View>
            <Feather name="chevron-right" size={18} color={Colors.onSurfaceTertiary} />
          </Pressable>
        </View>

        <Pressable onPress={onSignOut} style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.6 }]} testID="signout-button">
          <Feather name="log-out" size={16} color={Colors.brandPrimary} />
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>

        <Text style={styles.footer}>Made with care · Little Chapters</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  header: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.lg },
  kicker: { fontFamily: Fonts.text, fontSize: FontSize.xs, letterSpacing: 2, color: Colors.brandPrimary, textTransform: 'uppercase' },
  title: { fontFamily: Fonts.display, fontSize: FontSize['3xl'], color: Colors.onSurface, marginTop: Spacing.xs },
  subtitle: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, marginTop: Spacing.sm, lineHeight: 20, fontSize: FontSize.base },
  sectionLabel: { fontFamily: Fonts.text, color: Colors.onSurfaceTertiary, fontSize: FontSize.xs, letterSpacing: 2, marginHorizontal: Spacing.xl, marginTop: Spacing.xl, marginBottom: Spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.lg, gap: Spacing.sm },
  statCard: {
    width: '31%',
    backgroundColor: Colors.surfaceSecondary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    gap: 4,
  },
  statNum: { fontFamily: Fonts.display, fontSize: FontSize['2xl'], color: Colors.onSurface, marginTop: 4 },
  statLabel: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.xs, letterSpacing: 0.3 },
  card: { marginHorizontal: Spacing.lg, backgroundColor: Colors.surfaceSecondary, borderRadius: Radius.lg, paddingVertical: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, gap: Spacing.md },
  iconCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.brandTertiary, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1 },
  rowTitle: { fontFamily: Fonts.textMedium, color: Colors.onSurface, fontSize: FontSize.base },
  rowBody: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.sm, marginTop: 2 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.border, marginLeft: Spacing.lg + 36 + Spacing.md },
  signOut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, marginHorizontal: Spacing.lg, marginTop: Spacing.xl, paddingVertical: Spacing.lg, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.brandPrimary },
  signOutText: { color: Colors.brandPrimary, fontFamily: Fonts.textMedium, fontSize: FontSize.base, letterSpacing: 0.3 },
  footer: { textAlign: 'center', fontFamily: Fonts.text, color: Colors.onSurfaceTertiary, fontSize: FontSize.xs, marginTop: Spacing.xl, letterSpacing: 0.5 },
});
