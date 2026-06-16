import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';
import { Memories } from '@/src/api/client';
import { useAuth } from '@/src/auth/auth-context';

const PIN_LENGTH = 4;

export default function PasscodeScreen() {
  const { signIn, token } = useAuth();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const shake = useSharedValue(0);
  const submitted = useRef(false);

  useEffect(() => {
    if (token) router.replace('/(tabs)');
  }, [token]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const triggerShake = () => {
    shake.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
  };

  const onDigit = async (d: string) => {
    if (submitting) return;
    if (pin.length >= PIN_LENGTH) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const next = pin + d;
    setPin(next);
    setError('');
    if (next.length === PIN_LENGTH && !submitted.current) {
      submitted.current = true;
      setSubmitting(true);
      try {
        const res = await Memories.passcode(next);
        await signIn(res.token, res.is_admin);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        router.replace('/(tabs)');
      } catch (e: any) {
        triggerShake();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setError(e?.message || 'Incorrect passcode');
        setTimeout(() => {
          setPin('');
          submitted.current = false;
        }, 400);
      } finally {
        setSubmitting(false);
      }
    }
  };

  const onBack = () => {
    if (submitting) return;
    Haptics.selectionAsync().catch(() => {});
    setPin((p) => p.slice(0, -1));
    setError('');
  };

  const KEYS = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['', '0', 'back'],
  ];

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Text style={styles.brand} testID="brand-title">Little Chapters</Text>
          <Text style={styles.subtitle}>Enter your family passcode</Text>
        </View>

        <Animated.View style={[styles.dotsWrap, shakeStyle]}>
          {Array.from({ length: PIN_LENGTH }).map((_, i) => {
            const filled = i < pin.length;
            return (
              <View
                key={i}
                style={[styles.dot, filled && styles.dotFilled]}
                testID={`pin-dot-${i}`}
              />
            );
          })}
        </Animated.View>

        {error ? <Text style={styles.error} testID="pin-error">{error}</Text> : <View style={styles.errorSpace} />}

        <View style={styles.keypad} testID="passcode-keypad">
          {KEYS.map((row, ri) => (
            <View style={styles.keyRow} key={ri}>
              {row.map((k, ki) => {
                if (k === '') return <View style={styles.keyEmpty} key={ki} />;
                if (k === 'back') {
                  return (
                    <Pressable
                      key={ki}
                      onPress={onBack}
                      style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
                      testID="pin-back-button"
                    >
                      <Feather name="delete" size={22} color={Colors.onSurface} />
                    </Pressable>
                  );
                }
                return (
                  <Pressable
                    key={ki}
                    onPress={() => onDigit(k)}
                    style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
                    testID={`pin-key-${k}`}
                  >
                    <Text style={styles.keyText}>{k}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
        <Text style={styles.hint}>Default passcode: 1234</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  flex: { flex: 1, justifyContent: 'space-between' },
  header: { alignItems: 'center', marginTop: Spacing.xxxl, paddingHorizontal: Spacing.xl },
  brand: {
    fontFamily: Fonts.display,
    fontSize: FontSize['3xl'],
    color: Colors.onSurface,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Fonts.text,
    fontSize: FontSize.base,
    color: Colors.onSurfaceSecondary,
    marginTop: Spacing.sm,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  dotsWrap: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.lg, marginTop: Spacing.xxxl },
  dot: { width: 14, height: 14, borderRadius: 999, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: 'transparent' },
  dotFilled: { backgroundColor: Colors.brandPrimary, borderColor: Colors.brandPrimary },
  error: { textAlign: 'center', color: Colors.error, marginTop: Spacing.md, fontFamily: Fonts.text, fontSize: FontSize.base },
  errorSpace: { height: Spacing.md + 18 },
  keypad: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.lg },
  keyRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.md },
  key: {
    flex: 1,
    height: 64,
    marginHorizontal: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
  },
  keyEmpty: { flex: 1, marginHorizontal: Spacing.sm, height: 64 },
  keyPressed: { backgroundColor: Colors.surfaceSecondary },
  keyText: { fontFamily: Fonts.display, fontSize: FontSize['2xl'], color: Colors.onSurface },
  hint: { textAlign: 'center', color: Colors.onSurfaceTertiary, fontSize: FontSize.sm, marginBottom: Spacing.lg, fontFamily: Fonts.text },
});
