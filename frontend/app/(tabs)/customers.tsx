import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, TextInput, StyleSheet, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Customer, listCustomers, getLoansByCustomer } from '@/src/db';
import { formatCurrency } from '@/src/utils/format';
import { EmptyState, Loader } from '@/src/components/ui';

export default function CustomersScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const [customers, setCustomers] = useState<Array<Customer & { activeBalance?: number; hasActive?: boolean }>>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const list = await listCustomers(query);
    const enriched = await Promise.all(list.map(async c => {
      const loans = await getLoansByCustomer(c.id);
      const active = loans.filter(l => l.status === 'active');
      const bal = active.reduce((s, l) => s + l.balanceAmount, 0);
      return { ...c, activeBalance: bal, hasActive: active.length > 0 };
    }));
    setCustomers(enriched);
    setLoading(false);
  }, [query]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.surface }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: 8, paddingBottom: spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: c.onSurface, fontSize: 24, fontWeight: '600' }}>Customers</Text>
        <Pressable testID="add-customer-btn" onPress={() => router.push('/customer/new')} style={{ backgroundColor: c.brandPrimary, borderRadius: radius.pill, padding: 10 }}>
          <Ionicons name="add" size={20} color={c.onBrandPrimary} />
        </Pressable>
      </View>
      <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.sm }}>
        <View style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: c.border }}>
          <Ionicons name="search" size={18} color={c.onSurfaceTertiary} />
          <TextInput
            testID="customer-search-input"
            placeholder="Search name, phone, code"
            placeholderTextColor={c.onSurfaceTertiary}
            value={query}
            onChangeText={setQuery}
            style={{ flex: 1, color: c.onSurface, paddingVertical: 12, paddingHorizontal: 8, fontSize: 14 }}
          />
        </View>
      </View>
      {loading ? <Loader /> : (
        <FlatList
          data={customers}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: 100 }}
          ListEmptyComponent={<EmptyState icon="people-outline" title="No customers yet" subtitle="Tap + to add your first customer" />}
          renderItem={({ item }) => (
            <Pressable
              testID={`customer-item-${item.id}`}
              onPress={() => router.push(`/customer/${item.id}`)}
              style={({ pressed }) => ({
                backgroundColor: c.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm,
                borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center',
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.brandSecondary, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md, overflow: 'hidden' }}>
                {item.photo ? (
                  <Image source={{ uri: item.photo }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <Text style={{ color: c.onBrandSecondary, fontSize: 16, fontWeight: '600' }}>{item.name.charAt(0).toUpperCase()}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '500' }}>{item.name}</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>{item.customerCode} • {item.phone || 'No phone'}</Text>
              </View>
              {item.hasActive && (
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: c.brandPrimary, fontSize: 13, fontWeight: '600' }}>{formatCurrency(item.activeBalance || 0)}</Text>
                  <Text style={{ color: c.onSurfaceTertiary, fontSize: 10 }}>Outstanding</Text>
                </View>
              )}
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}
