import { FlatList, Text, View } from 'react-native';

import { Card, EmptyState } from '@/components/pc/ui';

export function WeightsSectionContent({
  weights,
  styles,
  formatDateTime,
  onDeleteWeight,
  IconButtonComponent,
}) {
  if (!weights.length) {
    return (
      <EmptyState
        title="Kilo kaydi yok"
        description="Duzenli kilo takibi icin kayit ekleyin."
      />
    );
  }

  return (
    <FlatList
      data={weights}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Card style={styles.contentCard}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.itemTitle}>{item.valueKg ?? item.weight} kg</Text>
              <Text style={styles.subText}>{formatDateTime(item.measuredAt)}</Text>
            </View>
            <IconButtonComponent
              icon="delete"
              tone="danger"
              onPress={() => onDeleteWeight(item)}
            />
          </View>
          {item.note ? <Text style={styles.noteText}>{item.note}</Text> : null}
        </Card>
      )}
      scrollEnabled={false}
      contentContainerStyle={styles.listContentSpaced}
      removeClippedSubviews
      initialNumToRender={8}
      maxToRenderPerBatch={12}
      windowSize={5}
    />
  );
}
