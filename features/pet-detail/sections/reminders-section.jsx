import { FlatList, Text, View } from 'react-native';

import { Card, Chip, EmptyState } from '@/components/pc/ui';

export function RemindersSectionContent({
  reminders,
  styles,
  formatDateTime,
  repeatTypeLabels,
  reminderTypeLabels,
  onEditReminder,
  onDeleteReminder,
  StateDotComponent,
  IconButtonComponent,
}) {
  if (!reminders.length) {
    return (
      <EmptyState
        title="Hatirlatma yok"
        description="Asi, ilac veya veteriner randevusu ekleyin."
      />
    );
  }

  return (
    <FlatList
      data={reminders}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Card style={styles.contentCard}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.itemTitle}>{item.title || 'Hatirlatma'}</Text>
              <Text style={styles.subText}>{formatDateTime(item.dueDate)}</Text>
              <Text style={styles.subText}>
                Tekrar: {repeatTypeLabels[item.repeatType] || 'Yok'}
                {item.repeatType === 'customDays' && item.customDaysInterval
                  ? ` (${item.customDaysInterval} gunde bir)`
                  : ''}
              </Text>
            </View>
            <Chip
              label={reminderTypeLabels[item.type] || item.type || 'Hatirlatma'}
              tone="primary"
            />
          </View>

          <View style={styles.footerRow}>
            <StateDotComponent active={!!item.active} />
            <View style={styles.inlineActions}>
              <IconButtonComponent
                icon="edit"
                tone="sky"
                onPress={() => onEditReminder(item)}
              />
              <IconButtonComponent
                icon="delete"
                tone="danger"
                onPress={() => onDeleteReminder(item)}
              />
            </View>
          </View>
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
