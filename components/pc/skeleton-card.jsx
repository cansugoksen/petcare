import { StyleSheet, View } from 'react-native';

import { PetCareTheme } from '@/constants/petcare-theme';

export function SkeletonCard({ lines = 3, style }) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.title} />
      {Array.from({ length: lines }).map((_, index) => (
        <View
          key={`line-${index}`}
          style={[
            styles.line,
            index === lines - 1 && styles.lineShort,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#F7FBFF',
    borderWidth: 1,
    borderColor: '#DCEAF6',
    borderRadius: PetCareTheme.radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  title: {
    height: 14,
    width: '48%',
    borderRadius: 6,
    backgroundColor: '#E4EEF7',
  },
  line: {
    height: 11,
    borderRadius: 6,
    backgroundColor: '#ECF3FA',
    width: '100%',
  },
  lineShort: {
    width: '68%',
  },
});
