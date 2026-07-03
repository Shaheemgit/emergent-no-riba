import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, FlatList, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Loan, listLoans, getCustomer } from '@/src/db';
import { formatCurrency, formatDate, isOverdue } from '@/src/utils/format';
import { Badge, EmptyState, Loader } from '@/src/components/ui';

type Filter = 'all' | 'active' | 'overdue' | 'completed';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'completed', label: 'Closed' },
];

export default function LoansScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const [loans, setLoans] = useState<Array<Loan & { customerName?: string }>>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const rawStatus = filter === 'overdue' ? 'active' : filter === 'all' ? 'all' : filter;
    const list = await listLoans(rawStatus);
    const filtered = filter === 'overdue' ? list.filter(l => isOverdue(l.dueDate)) : list;
    const enriched = await Promise.all(filtered.map(async l => {
      const cust = await getCustomer(l.customerId);
      return { ...l, customerName: cust?.name || 'Unknown' };
    }));
    setLoans(enriched);
    setLoading(false);
  }, [filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.surface }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: 8, paddingBottom: spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: c.onSurface, fontSize: 24, fontWeight: '600' }}>Loans</Text>
        <Pressable testID="add-loan-btn" onPress={() => router.push('/loan/new')} style={{ backgroundColor: c.brandPrimary, borderRadius: radius.pill, padding: 10 }}>
          <Ionicons name="add" size={20} color={c.onBrandPrimary} />
        </Pressable>
      </View>

      {/* Chip row (fixed height, horizontal scroll) */}
      <View style={{ height: 56, justifyContent: 'center' }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.md, gap: 8, alignItems: 'center' }}>
          {FILTERS.map(f => {
            const selected = filter === f.key;
            return (
              <Pressable
                key={f.key}
                testID={`chip-${f.key}`}
                onPress={() => setFilter(f.key)}
                style={{
                  height: 36, paddingHorizontal: 16, borderRadius: radius.pill,
                  backgroundColor: selected ? c.brandPrimary : c.surfaceSecondary,
                  borderWidth: 1, borderColor: selected ? c.brandPrimary : c.border,
                  alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}
              >
                <Text style={{ color: selected ? c.onBrandPrimary : c.onSurfaceSecondary, fontSize: 13, fontWeight: '500' }}>{f.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? <Loader /> : (
        <FlatList
          data={loans}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: 100, paddingTop: 8 }}
          ListEmptyComponent={<EmptyState icon="wallet-outline" title="No loans" subtitle="Tap + to create a new loan" />}
          renderItem={({ item }) => {
            const paid = item.principalAmount - item.balanceAmount;
            const pct = item.principalAmount > 0 ? Math.min(100, (paid / item.principalAmount) * 100) : 0;
            const overdue = item.status === 'active' && isOverdue(item.dueDate);
            return (
              <Pressable
                testID={`loan-item-${item.id}`}
                onPress={() => router.push(`/loan/${item.id}`)}
                style={({ pressed }) => ({
                  backgroundColor: c.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm,
                  borderWidth: 1, borderColor: c.border, opacity: pressed ? 0.7 : 1,
                })}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '500' }}>{item.customerName}</Text>
                    <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>{item.loanNumber} • Due {formatDate(item.dueDate)}</Text>
                  </View>
                  <Badge label={overdue ? 'Overdue' : item.status === 'active' ? 'Active' : item.status === 'completed' ? 'Closed' : item.status} tone={overdue ? 'error' : item.status === 'completed' ? 'success' : 'brand'} />
                </View>
                <View style={{ marginTop: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View>
                    <Text style={{ color: c.onSurfaceTertiary, fontSize: 11 }}>Principal</Text>
                    <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: '500' }}>{formatCurrency(item.principalAmount)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: c.onSurfaceTertiary, fontSize: 11 }}>Balance</Text>
                    <Text style={{ color: overdue ? c.error : c.brandPrimary, fontSize: 14, fontWeight: '600' }}>{formatCurrency(item.balanceAmount)}</Text>
                  </View>
                </View>
                <View style={{ marginTop: 10, height: 6, borderRadius: 3, backgroundColor: c.surfaceTertiary, overflow: 'hidden' }}>
                  <View style={{ width: `${pct}%`, height: '100%', backgroundColor: c.brandPrimary }} />
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
