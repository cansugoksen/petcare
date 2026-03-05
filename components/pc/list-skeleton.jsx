import { View } from 'react-native';

import { SkeletonCard } from '@/components/pc/skeleton-card';

export function ListSkeleton({ count = 4, lines = 3 }) {
  return (
    <View style={{ gap: 10 }}>
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={`skeleton-${index}`} lines={lines} />
      ))}
    </View>
  );
}
