import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { useAuth } from '@/src/auth/auth-context';

export default function ProfileScreen() {
  const { isAdmin, signOut } = useAuth();

  const onSignOut = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    await signOut();
    router.replace('/passcode');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID="profile-screen">
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.xxxl }}>
        <View style={styles.header}>
          <Text style={styles.kicker}>PROFILE</Text>
          <Text style={styles.title}>Little Chapters</Text>
          <Text style={styles.subtitle}>A home for every occasion, album, caption, and little story.</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.iconCircle}><Feather name="user-check" size={18} color={Colors.brandPrimary} /></View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Family Admin</Text>
              <Text style={styles.rowBody}>{isAdmin ? 'Signed in. You can curate memories.' : 'Guest mode.'}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={styles.iconCircle}><Feather name="cloud" size={18} color={Colors.brandPrimary} /></View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Synced with chapterly.life</Text>
              <Text style={styles.rowBody}>Memories live in your family library.</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionLabel}>QUICK ACTIONS</Text>
        <View style={styles.card}>
          <Pressable style={styles.row} onPress={() => router.push('/(tabs)/occasions')} testID="action-browse-occasions">
            <View style={styles.iconCircle}><Feather name="calendar" size={18} color={Colors.brandPrimary} /></View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Browse Occasions</Text>
              <Text style={styles.rowBody}>Filter by life event.</Text>
            </View>
            <Feather name="chevron-right" size={18} color={Colors.onSurfaceTertiary} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable style={styles.row} onPress={() => router.push('/(tabs)/albums')} testID="action-browse-albums">
            <View style={styles.iconCircle}><Feather name="image" size={18} color={Colors.brandPrimary} /></View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Browse Albums</Text>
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
  sectionLabel: {
    fontFamily: Fonts.text,
    color: Colors.onSurfaceTertiary,
    fontSize: FontSize.xs,
    letterSpacing: 2,
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  card: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, gap: Spacing.md },
  iconCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.brandTertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  rowText: { flex: 1 },
  rowTitle: { fontFamily: Fonts.textMedium, color: Colors.onSurface, fontSize: FontSize.base },
  rowBody: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.sm, marginTop: 2 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.border, marginLeft: Spacing.lg + 36 + Spacing.md },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.brandPrimary,
  },
  signOutText: { color: Colors.brandPrimary, fontFamily: Fonts.textMedium, fontSize: FontSize.base, letterSpacing: 0.3 },
  footer: { textAlign: 'center', fontFamily: Fonts.text, color: Colors.onSurfaceTertiary, fontSize: FontSize.xs, marginTop: Spacing.xl, letterSpacing: 0.5 },
});
