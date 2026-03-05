import { FlatList, Text, View } from 'react-native';

import { Card, Chip, EmptyState } from '@/components/pc/ui';

export function LogsSectionContent({
  logs,
  styles,
  formatDateTime,
  onDeleteLog,
  IconButtonComponent,
}) {
  if (!logs.length) {
    return (
      <EmptyState
        title="Saglik notu yok"
        description="Belirti ve davranis gozlemlerini kaydedin."
      />
    );
  }

  return (
    <FlatList
      data={logs}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Card style={styles.contentCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.itemTitle}>{formatDateTime(item.loggedAt)}</Text>
            <IconButtonComponent
              icon="delete"
              tone="danger"
              onPress={() => onDeleteLog(item)}
            />
          </View>

          {(item.tags || []).length ? (
            <View style={styles.tagsWrap}>
              {(item.tags || []).map((tag) => (
                <Chip key={tag} label={tag} />
              ))}
            </View>
          ) : null}

          <Text style={styles.noteText}>{item.note || 'Not yok'}</Text>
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
