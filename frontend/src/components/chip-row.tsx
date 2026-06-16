import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, Fonts, FontSize, Radius, Spacing } from '@/src/theme';

type ChipRowProps = {
  items: { id: string; label: string }[];
  selected: string;
  onSelect: (id: string) => void;
  testIDPrefix?: string;
};

export default function ChipRow({ items, selected, onSelect, testIDPrefix = 'chip' }: ChipRowProps) {
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {items.map((item) => {
          const isActive = item.id === selected;
          return (
            <View key={item.id} style={styles.chipWrap}>
              <Text
                onPress={() => onSelect(item.id)}
                style={[styles.chip, isActive ? styles.chipActive : styles.chipInactive]}
                testID={`${testIDPrefix}-${item.id}`}
              >
                {item.label}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 56, backgroundColor: Colors.surface },
  row: { paddingHorizontal: Spacing.lg, gap: Spacing.sm, alignItems: 'center' },
  chipWrap: { flexShrink: 0 },
  chip: {
    height: 36,
    lineHeight: 36,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.pill,
    fontFamily: Fonts.text,
    fontSize: FontSize.sm,
    letterSpacing: 0.5,
    borderWidth: 1,
    overflow: 'hidden',
  },
  chipInactive: { color: Colors.onSurfaceSecondary, borderColor: Colors.border, backgroundColor: Colors.surface },
  chipActive: { color: Colors.onBrandPrimary, borderColor: Colors.brandPrimary, backgroundColor: Colors.brandPrimary },
});
