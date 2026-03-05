import { Pressable, SectionList, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Card, Chip, EmptyState } from '@/components/pc/ui';

export function TimelineSectionContent({
  timelineFocusDate,
  setTimelineFocusDate,
  timelineGroups,
  timelineTypeFilter,
  setTimelineTypeFilter,
  timelineFilters,
  timelineSections,
  handleTimelineEventPress,
  getTimelineTypeUi,
  formatMonthYearTR,
  shiftMonth,
  formatEventTime,
  formatTRY,
  styles,
}) {
  return (
    <>
      <Card style={styles.expenseFilterCard}>
        <View style={styles.expenseFilterTop}>
          <Text style={styles.itemTitle}>Zaman Akisi</Text>
          <Chip label={`${timelineGroups.length} gun`} />
        </View>
        <View style={styles.monthNavRow}>
          <Pressable
            onPress={() => setTimelineFocusDate((prev) => shiftMonth(prev, -1))}
            style={({ pressed }) => [styles.monthNavBtn, pressed && { opacity: 0.9 }]}>
            <MaterialIcons name="chevron-left" size={18} color="#2D6C9E" />
          </Pressable>
          <View style={styles.monthPill}>
            <MaterialIcons name="calendar-month" size={14} color="#4B7697" />
            <Text style={styles.monthPillText}>{formatMonthYearTR(timelineFocusDate)}</Text>
          </View>
          <Pressable
            onPress={() => setTimelineFocusDate((prev) => shiftMonth(prev, 1))}
            style={({ pressed }) => [styles.monthNavBtn, pressed && { opacity: 0.9 }]}>
            <MaterialIcons name="chevron-right" size={18} color="#2D6C9E" />
          </Pressable>
        </View>
        <View style={styles.timelineFilterRow}>
          {timelineFilters.map((filter) => {
            const active = timelineTypeFilter === filter.key;
            return (
              <Pressable
                key={filter.key}
                onPress={() => setTimelineTypeFilter(filter.key)}
                style={({ pressed }) => [
                  styles.timelineFilterChip,
                  active && styles.timelineFilterChipActive,
                  pressed && { opacity: 0.9 },
                ]}>
                <MaterialIcons name={filter.icon} size={13} color={active ? '#1E5B86' : '#6B8BA1'} />
                <Text style={[styles.timelineFilterChipText, active && styles.timelineFilterChipTextActive]}>
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {timelineSections.length === 0 ? (
        <EmptyState
          title="Timeline bos"
          description="Secili ay ve filtre icin saglik olayi bulunmuyor."
        />
      ) : (
        <SectionList
          sections={timelineSections}
          keyExtractor={(item) => item.id}
          renderSectionHeader={({ section }) => (
            <View style={styles.timelineDayHeader}>
              <Text style={styles.timelineDayTitle}>{section.title}</Text>
              <Chip label={`${section.count} olay`} />
            </View>
          )}
          renderItem={({ item: event }) => {
            const ui = getTimelineTypeUi(event.type);
            return (
              <Pressable onPress={() => handleTimelineEventPress(event)} style={({ pressed }) => [pressed && { opacity: 0.92 }]}>
                <Card style={styles.timelineCard}>
                  <View style={styles.rowBetween}>
                    <View style={styles.timelineLeft}>
                      <View style={[styles.timelineIconWrap, { backgroundColor: ui.bg, borderColor: ui.border }]}>
                        <MaterialIcons name={ui.icon} size={16} color={ui.color} />
                      </View>
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={styles.itemTitle}>{event.title || 'Olay'}</Text>
                        <Text style={styles.subText}>{event.summary || 'Kayit detayi'}</Text>
                      </View>
                    </View>
                    <View style={styles.timelineRight}>
                      <Text style={styles.timelineTimeText}>{formatEventTime(event.occurredAt)}</Text>
                      <Chip label={ui.label} />
                    </View>
                  </View>

                  {event.type === 'expense' && Number(event.amount || 0) > 0 ? <Text style={styles.timelineMetaLine}>{formatTRY(event.amount)}</Text> : null}
                  {event.type === 'weight' && (event.valueKg || event.valueKg === 0) ? <Text style={styles.timelineMetaLine}>{event.valueKg} kg</Text> : null}
                  {event.type === 'log' && (event.tags || []).length ? (
                    <View style={styles.tagsWrap}>
                      {(event.tags || []).slice(0, 4).map((tag) => (
                        <Chip key={`${event.id}-${tag}`} label={tag} />
                      ))}
                    </View>
                  ) : null}
                </Card>
              </Pressable>
            );
          }}
          scrollEnabled={false}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.timelineListContent}
          removeClippedSubviews
          initialNumToRender={12}
          maxToRenderPerBatch={16}
          windowSize={7}
        />
      )}

    </>
  );
}
