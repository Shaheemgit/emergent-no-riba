import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl, StyleSheet, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme, spacing, radius } from '@/src/theme';
import { getDashboardStats, DashboardStats, listLoans, listPayments, getSetting, getCustomer, Loan } from '@/src/db';
import { formatCurrency, formatCurrencyShort, formatDate, isOverdue } from '@/src/utils/format';
import { Card, Loader } from '@/src/components/ui';

const HERO_BG = 'https://images.unsplash.com/photo-1578059456805-cd4809a05d70?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHwyfHxhYnN0cmFjdCUyMGVtZXJhbGQlMjBncmVlbiUyMG1vZGVybiUyMHRleHR1cmV8ZW58MHx8fHwxNzgyNDQ1OTM4fDA&ixlib=rb-4.1.0&q=85';

export default function Dashboard() {
  const { c, isDark } = useTheme();
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [overdue, setOverdue] = useState<Array<Loan & { customerName?: string }>>([]);
  const [orgName, setOrgName] = useState('Amanah Finance');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const s = await getDashboardStats();
    setStats(s);
    const loans = await listLoans('active');
    const overdueList = loans.filter(l => isOverdue(l.dueDate));
    const enriched = await Promise.all(overdueList.slice(0, 5).map(async l => {
      const cust = await getCustomer(l.customerId);
      return { ...l, customerName: cust?.name };
    }));
    setOverdue(enriched);
    const org = await getSetting('organizationName');
    if (org) setOrgName(org);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (!stats) return <Loader />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.surface }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.brandPrimary} />}
      >
        {/* Header */}
        <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: c.onSurfaceTertiary, fontSize: 13 }}>Assalamu Alaikum</Text>
            <Text style={{ color: c.onSurface, fontSize: 22, fontWeight: '600' }}>{orgName}</Text>
          </View>
          <Pressable testID="search-btn" onPress={() => router.push('/search')} style={{ padding: 10, backgroundColor: c.surfaceSecondary, borderRadius: radius.pill }}>
            <Ionicons name="search" size={20} color={c.onSurface} />
          </Pressable>
        </View>

        {/* Hero card */}
        <View style={{ marginHorizontal: spacing.md, borderRadius: radius.lg, overflow: 'hidden' }}>
          <ImageBackground source={{ uri: HERO_BG }} style={{ padding: spacing.lg, minHeight: 180 }} imageStyle={{ borderRadius: radius.lg }}>
            <LinearGradient colors={['rgba(4,120,87,0.5)', 'rgba(6,78,59,0.95)']} style={StyleSheet.absoluteFillObject} />
            <View>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase' }}>Total Fund</Text>
              <Text style={{ color: '#fff', fontSize: 32, fontWeight: '600', marginTop: 4 }}>{formatCurrency(stats.totalFund)}</Text>
              <View style={{ flexDirection: 'row', marginTop: spacing.md, gap: spacing.lg }}>
                <View>
                  <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>Cash Available</Text>
                  <Text style={{ color: '#fff', fontSize: 16, fontWeight: '500' }}>{formatCurrencyShort(stats.cashAvailable)}</Text>
                </View>
                <View>
                  <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>Outstanding</Text>
                  <Text style={{ color: '#fff', fontSize: 16, fontWeight: '500' }}>{formatCurrencyShort(stats.outstandingAmount)}</Text>
                </View>
              </View>
            </View>
          </ImageBackground>
        </View>

        {/* KPIs grid */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: spacing.md, marginTop: spacing.md, gap: spacing.sm }}>
          <KPI label="Today's Collection" value={formatCurrency(stats.todaysCollection)} icon="today" tint={c.brandPrimary} />
          <KPI label="This Month" value={formatCurrency(stats.monthlyCollection)} icon="calendar" tint={c.success} />
          <KPI label="Active Loans" value={String(stats.activeLoans)} icon="wallet-outline" tint={c.brandPrimary} />
          <KPI label="Overdue" value={String(stats.overdueLoans)} icon="alert-circle" tint={c.error} />
          <KPI label="Customers" value={String(stats.totalCustomers)} icon="people-outline" tint={c.onSurface} />
          <KPI label="Closed" value={String(stats.closedLoans)} icon="checkmark-circle" tint={c.success} />
        </View>

        {/* Quick actions */}
        <View style={{ paddingHorizontal: spacing.md, marginTop: spacing.lg }}>
          <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: '600', marginBottom: spacing.sm }}>Quick Actions</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <QuickAction testID="qa-new-customer" icon="person-add" label="Customer" onPress={() => router.push('/customer/new')} />
            <QuickAction testID="qa-new-loan" icon="add-circle" label="Loan" onPress={() => router.push('/loan/new')} />
            <QuickAction testID="qa-new-payment" icon="cash" label="Payment" onPress={() => router.push('/payment/new')} />
            <QuickAction testID="qa-reports" icon="stats-chart" label="Reports" onPress={() => router.push('/reports')} />
          </View>
        </View>

        {/* Overdue */}
        {overdue.length > 0 && (
          <View style={{ paddingHorizontal: spacing.md, marginTop: spacing.lg }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
              <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: '600' }}>Action Needed</Text>
              <Pressable onPress={() => router.push('/(tabs)/loans')}><Text style={{ color: c.brandPrimary, fontSize: 13 }}>View all</Text></Pressable>
            </View>
            {overdue.map(l => (
              <Card key={l.id} testID={`overdue-${l.id}`} style={{ marginBottom: spacing.sm }} onPress={() => router.push(`/loan/${l.id}`)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '500' }}>{l.customerName}</Text>
                    <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>Due {formatDate(l.dueDate)} • {l.loanNumber}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: c.error, fontSize: 15, fontWeight: '600' }}>{formatCurrency(l.balanceAmount)}</Text>
                    <Text style={{ color: c.error, fontSize: 11 }}>Overdue</Text>
                  </View>
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const KPI = ({ label, value, icon, tint }: { label: string; value: string; icon: any; tint: string }) => {
  const { c } = useTheme();
  return (
    <View style={{ flexBasis: '48%', flexGrow: 1, backgroundColor: c.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <Ionicons name={icon} size={16} color={tint} />
        <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>{label}</Text>
      </View>
      <Text style={{ color: c.onSurface, fontSize: 18, fontWeight: '600' }}>{value}</Text>
    </View>
  );
};

const QuickAction = ({ icon, label, onPress, testID }: { icon: any; label: string; onPress: () => void; testID?: string }) => {
  const { c } = useTheme();
  return (
    <Pressable testID={testID} onPress={onPress} style={({ pressed }) => ({ flex: 1, backgroundColor: c.brandSecondary, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Ionicons name={icon} size={22} color={c.onBrandSecondary} />
      <Text style={{ color: c.onBrandSecondary, fontSize: 11, fontWeight: '500', marginTop: 4 }}>{label}</Text>
    </Pressable>
  );
};
