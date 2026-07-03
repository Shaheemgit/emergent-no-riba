import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Card, Row, Loader } from '@/src/components/ui';
import { getDashboardStats, listLoans, listPayments, getCustomer, DashboardStats, listInvestors } from '@/src/db';
import { formatCurrency, formatDate, isOverdue } from '@/src/utils/format';

export default function Reports() {
  const { c } = useTheme();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [outstanding, setOutstanding] = useState<Array<{ id: string; name: string; loanNumber: string; balance: number; overdue: boolean }>>([]);
  const [today, setToday] = useState<number>(0);
  const [thisMonth, setThisMonth] = useState<number>(0);
  const [investorsTotal, setInvestorsTotal] = useState<number>(0);

  const load = useCallback(async () => {
    const s = await getDashboardStats();
    setStats(s);
    const activeLoans = await listLoans('active');
    const out = await Promise.all(activeLoans.map(async l => {
      const cust = await getCustomer(l.customerId);
      return { id: l.id, name: cust?.name || 'Unknown', loanNumber: l.loanNumber, balance: l.balanceAmount, overdue: isOverdue(l.dueDate) };
    }));
    setOutstanding(out.sort((a, b) => b.balance - a.balance));
    const allPayments = await listPayments();
    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);
    setToday(allPayments.filter(p => p.paymentDate.slice(0, 10) === todayStr).reduce((s, p) => s + p.amount, 0));
    setThisMonth(allPayments.filter(p => p.paymentDate.slice(0, 7) === monthStr).reduce((s, p) => s + p.amount, 0));
    const investors = await listInvestors();
    setInvestorsTotal(investors.reduce((s, i) => s + i.contribution, 0));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!stats) return <Loader />;

  return (
    <Screen title="Reports" showBack>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
        <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Cash Report</Text>
        <Card style={{ marginBottom: spacing.md }}>
          <Row label="Total Investor Fund" value={formatCurrency(investorsTotal)} />
          <Row label="Total Disbursed" value={formatCurrency(stats.totalLoanAmount)} />
          <Row label="Total Collected" value={formatCurrency(stats.collectedAmount)} />
          <Row label="Outstanding" value={formatCurrency(stats.outstandingAmount)} />
          <Row label="Cash Available" value={formatCurrency(stats.cashAvailable)} />
        </Card>

        <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Collection</Text>
        <Card style={{ marginBottom: spacing.md }}>
          <Row label="Today" value={formatCurrency(today)} />
          <Row label="This Month" value={formatCurrency(thisMonth)} />
          <Row label="All-time" value={formatCurrency(stats.collectedAmount)} />
        </Card>

        <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Loan Register</Text>
        <Card style={{ marginBottom: spacing.md }}>
          <Row label="Total Loans" value={String(stats.activeLoans + stats.closedLoans)} />
          <Row label="Active" value={String(stats.activeLoans)} />
          <Row label="Overdue" value={String(stats.overdueLoans)} />
          <Row label="Closed" value={String(stats.closedLoans)} />
          <Row label="Total Customers" value={String(stats.totalCustomers)} />
        </Card>

        <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Outstanding Report ({outstanding.length})</Text>
        {outstanding.map(o => (
          <Card key={o.id} style={{ marginBottom: 8 }} testID={`outstanding-${o.id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: '500' }}>{o.name}</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>{o.loanNumber}{o.overdue ? ' • Overdue' : ''}</Text>
              </View>
              <Text style={{ color: o.overdue ? c.error : c.brandPrimary, fontSize: 14, fontWeight: '600' }}>{formatCurrency(o.balance)}</Text>
            </View>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
