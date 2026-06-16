import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { useAuth } from '@/src/auth/auth-context';

export default function AdminFab() {
  const { isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  if (!isAdmin) return null;

  const go = (path: any) => {
    setOpen(false);
    Haptics.selectionAsync().catch(() => {});
    router.push(path);
  };

  const actions = [
    { icon: 'calendar', label: 'New Occasion', sub: 'With dedicated-page template', path: '/create-occasion', test: 'fab-new-occasion' },
    { icon: 'plus-square', label: 'New Album', sub: 'Group photos by theme', path: '/create-album', test: 'fab-new-album' },
    { icon: 'inbox', label: 'Pending Uploads', sub: 'Review guest contributions', path: '/pending', test: 'fab-pending' },
    { icon: 'settings', label: 'Manage Albums', sub: 'Visibility & guest links', path: '/manage-albums', test: 'fab-manage' },
  ] as const;

  return (
    <>
      <Pressable
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); setOpen(true); }}
        style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.95 }] }]}
        testID="admin-fab"
      >
        <Feather name="plus" size={24} color={Colors.onBrandPrimary} />
      </Pressable>
      <Modal visible={open} animationType="fade" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.title}>Curate</Text>
            <Text style={styles.subtitle}>What would you like to add or review?</Text>
            {actions.map((a) => (
              <Pressable key={a.path} style={styles.row} onPress={() => go(a.path)} testID={a.test}>
                <View style={styles.iconCircle}><Feather name={a.icon as any} size={18} color={Colors.brandPrimary} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{a.label}</Text>
                  <Text style={styles.rowSub}>{a.sub}</Text>
                </View>
                <Feather name="chevron-right" size={18} color={Colors.onSurfaceTertiary} />
              </Pressable>
            ))}
            <Pressable style={styles.cancel} onPress={() => setOpen(false)} testID="admin-fab-cancel">
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: Spacing.lg,
    bottom: 90,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(44,42,38,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  handle: { width: 36, height: 4, borderRadius: 999, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: Spacing.lg },
  title: { fontFamily: Fonts.display, fontSize: FontSize['2xl'], color: Colors.onSurface, marginBottom: 2 },
  subtitle: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, marginBottom: Spacing.lg, fontSize: FontSize.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.md, paddingHorizontal: Spacing.sm },
  iconCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.brandTertiary, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: Fonts.textMedium, color: Colors.onSurface, fontSize: FontSize.base },
  rowSub: { fontFamily: Fonts.text, color: Colors.onSurfaceSecondary, fontSize: FontSize.sm, marginTop: 2 },
  cancel: { marginTop: Spacing.md, paddingVertical: Spacing.md, alignItems: 'center', borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border },
  cancelText: { fontFamily: Fonts.textMedium, color: Colors.onSurface, fontSize: FontSize.base },
});
