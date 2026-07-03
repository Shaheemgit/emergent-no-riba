import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { listInvestors, Investor } from '@/src/db';
import { formatCurrency } from '@/src/utils/format';
import { EmptyState, Loader } from '@/src/components/ui';

export default function InvestorsScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const list = await listInvestors();
    setInvestors(list);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const total = investors.reduce((s, i) => s + i.contribution, 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.surface }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: 8, paddingBottom: spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: c.onSurface, fontSize: 24, fontWeight: '600' }}>Investors</Text>
        <Pressable testID="add-investor-btn" onPress={() => router.push('/investor/new')} style={{ backgroundColor: c.brandPrimary, borderRadius: radius.pill, padding: 10 }}>
          <Ionicons name="add" size={20} color={c.onBrandPrimary} />
        </Pressable>
      </View>

      <View style={{ marginHorizontal: spacing.md, marginBottom: spacing.md, backgroundColor: c.brandSecondary, borderRadius: radius.lg, padding: spacing.lg }}>
        <Text style={{ color: c.onBrandSecondary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>Total Investor Fund</Text>
        <Text style={{ color: c.onBrandSecondary, fontSize: 28, fontWeight: '600', marginTop: 4 }}>{formatCurrency(total)}</Text>
        <Text style={{ color: c.onBrandSecondary, fontSize: 12, marginTop: 4, opacity: 0.8 }}>{investors.length} investor{investors.length !== 1 ? 's' : ''}</Text>
      </View>

      {loading ? <Loader /> : (
        <FlatList
          data={investors}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: 100 }}
          ListEmptyComponent={<EmptyState icon="briefcase-outline" title="No investors" subtitle="Tap + to add capital provider" />}
          renderItem={({ item }) => {
            const pct = total > 0 ? ((item.contribution / total) * 100).toFixed(1) : '0';
            return (
              <Pressable
                testID={`investor-item-${item.id}`}
                onPress={() => router.push(`/investor/${item.id}`)}
                style={({ pressed }) => ({
                  backgroundColor: c.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm,
                  borderWidth: 1, borderColor: c.border, opacity: pressed ? 0.7 : 1,
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.brandSecondary, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md }}>
                    <Ionicons name="person" size={20} color={c.onBrandSecondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '500' }}>{item.name}</Text>
                    <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>{item.phone || 'No phone'} • {pct}% of fund</Text>
                  </View>
                  <Text style={{ color: c.brandPrimary, fontSize: 15, fontWeight: '600' }}>{formatCurrency(item.contribution)}</Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
