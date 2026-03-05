import { FlatList, Pressable, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Card, Chip, EmptyState } from '@/components/pc/ui';

export function ExpensesSectionContent({
  expenses,
  filteredExpenses,
  filteredExpenseInsights,
  expenseFocusDate,
  setExpenseFocusDate,
  expenseYearOptions,
  monthlyTrend,
  expenseRows,
  formatTRY,
  compactTRY,
  formatDateTime,
  shiftMonth,
  formatMonthYearTR,
  getExpenseCategoryColor,
  expenseCategoryLabels,
  onEditExpense,
  onDeleteExpense,
  ExpenseStatCardComponent,
  IconButtonComponent,
  styles,
}) {
  if (!expenses.length) {
    return (
      <EmptyState
        title="Gider kaydi yok"
        description="Veteriner, ilac ve bakim giderlerini ekleyerek aylik analizi baslatin."
      />
    );
  }

  return (
    <>
      <Card style={styles.expenseFilterCard}>
        <View style={styles.expenseFilterTop}>
          <Text style={styles.itemTitle}>Analiz Donemi</Text>
          <Chip label={`${filteredExpenses.length} kayit`} />
        </View>
        <View style={styles.monthNavRow}>
          <Pressable
            onPress={() => setExpenseFocusDate((prev) => shiftMonth(prev, -1))}
            style={({ pressed }) => [styles.monthNavBtn, pressed && { opacity: 0.9 }]}>
            <MaterialIcons name="chevron-left" size={18} color="#2D6C9E" />
          </Pressable>
          <View style={styles.monthPill}>
            <MaterialIcons name="calendar-month" size={14} color="#4B7697" />
            <Text style={styles.monthPillText}>{formatMonthYearTR(expenseFocusDate)}</Text>
          </View>
          <Pressable
            onPress={() => setExpenseFocusDate((prev) => shiftMonth(prev, 1))}
            style={({ pressed }) => [styles.monthNavBtn, pressed && { opacity: 0.9 }]}>
            <MaterialIcons name="chevron-right" size={18} color="#2D6C9E" />
          </Pressable>
        </View>
        <View style={styles.yearFilterRow}>
          {expenseYearOptions.map((year) => {
            const selected = year === expenseFocusDate.getFullYear();
            return (
              <Pressable
                key={String(year)}
                onPress={() => setExpenseFocusDate((prev) => new Date(year, prev.getMonth(), 1))}
                style={({ pressed }) => [
                  styles.yearChip,
                  selected && styles.yearChipSelected,
                  pressed && { opacity: 0.9 },
                ]}>
                <Text style={[styles.yearChipText, selected && styles.yearChipTextSelected]}>{year}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={styles.expenseSummaryCard}>
        <View style={styles.expenseOverviewRow}>
          <ExpenseStatCardComponent
            label="Secili Ay"
            value={formatTRY(filteredExpenseInsights.monthTotal)}
            tone="violet"
          />
          <ExpenseStatCardComponent
            label="Secili Yil"
            value={formatTRY(filteredExpenseInsights.yearTotal)}
            tone="sky"
          />
        </View>
        <View style={styles.expenseOverviewRow}>
          <ExpenseStatCardComponent label="Kayit" value={`${filteredExpenses.length}`} tone="mint" />
          <ExpenseStatCardComponent
            label="Ortalama"
            value={formatTRY(filteredExpenseInsights.avgAmount)}
            tone="amber"
          />
        </View>
      </Card>

      {monthlyTrend.length ? (
        <Card style={styles.contentCard}>
          <Text style={styles.itemTitle}>Son 6 Ay Gider Trendi</Text>
          <View style={styles.barChartWrap}>
            {monthlyTrend.map((row) => (
              <Pressable
                key={row.key}
                onPress={() => setExpenseFocusDate(new Date(row.date))}
                style={({ pressed }) => [styles.barCol, pressed && { opacity: 0.92 }]}>
                <Text style={styles.barValueText}>{row.total > 0 ? compactTRY(row.total) : '0'}</Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      row.isSelected && styles.barFillSelected,
                      { height: `${Math.max(4, row.ratio * 100)}%` },
                    ]}
                  />
                </View>
                <Text style={[styles.barLabel, row.isSelected && styles.barLabelSelected]}>{row.label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}

      {filteredExpenseInsights.topCategories.length ? (
        <Card style={styles.contentCard}>
          <Text style={styles.itemTitle}>Kategori Dagilimi (Secili Ay)</Text>
          <View style={styles.categoryList}>
            {filteredExpenseInsights.topCategories.map((row) => (
              <View key={row.category} style={styles.categoryRowWrap}>
                <View style={styles.categoryRow}>
                  <View style={styles.categoryLeft}>
                    <View style={[styles.categoryDot, { backgroundColor: getExpenseCategoryColor(row.category) }]} />
                    <Text style={styles.subText}>{expenseCategoryLabels[row.category] || 'Diger'}</Text>
                  </View>
                  <Text style={styles.categoryValue}>{formatTRY(row.total)}</Text>
                </View>
                <View style={styles.categoryBarTrack}>
                  <View
                    style={[
                      styles.categoryBarFill,
                      {
                        width: `${Math.max(6, row.ratio * 100)}%`,
                        backgroundColor: getExpenseCategoryColor(row.category),
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      <FlatList
        data={expenseRows}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card style={styles.contentCard}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.itemTitle}>{item.title || expenseCategoryLabels[item.category] || 'Gider'}</Text>
                <Text style={styles.subText}>
                  {(expenseCategoryLabels[item.category] || 'Gider')} • {formatDateTime(item.expenseDate)}
                </Text>
                {item.clinicName ? <Text style={styles.subText}>Kurum: {item.clinicName}</Text> : null}
              </View>
              <View style={styles.expenseRight}>
                <Text style={styles.expenseAmount}>{formatTRY(Number(item.amount || 0))}</Text>
                <View style={styles.inlineActions}>
                  <IconButtonComponent icon="edit" tone="sky" onPress={() => onEditExpense(item)} />
                  <IconButtonComponent icon="delete" tone="danger" onPress={() => onDeleteExpense(item)} />
                </View>
              </View>
            </View>
            {item.note ? <Text style={styles.noteText}>{item.note}</Text> : null}
          </Card>
        )}
        scrollEnabled={false}
        removeClippedSubviews
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={5}
        contentContainerStyle={styles.expenseListContent}
      />

      {!filteredExpenses.length ? (
        <Card style={styles.contentCard}>
          <Text style={styles.subText}>
            Secili ay icin gider kaydi bulunmuyor. Yine de yillik toplamlar ustte gorunur.
          </Text>
        </Card>
      ) : null}
    </>
  );
}
