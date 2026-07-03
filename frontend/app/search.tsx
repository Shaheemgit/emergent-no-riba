import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Card, EmptyState } from '@/src/components/ui';
import { globalSearch, Customer, Loan, Payment } from '@/src/db';
import { formatCurrency } from '@/src/utils/format';

export default function Search() {
  const { c } = useTheme();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<{ customers: Customer[]; loans: Loan[]; payments: Payment[] }>({ customers: [], loans: [], payments: [] });

  const runSearch = async (v: string) => {
    setQ(v);
    if (v.length < 2) { setResults({ customers: [], loans: [], payments: [] }); return; }
    const r = await globalSearch(v);
    setResults(r);
  };

  const hasResults = results.customers.length + results.loans.length + results.payments.length > 0;

  return (
    <Screen title="Search" showBack>
      <View style={{ padding: spacing.md }}>
        <View style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: c.border }}>
          <Ionicons name="search" size={18} color={c.onSurfaceTertiary} />
          <TextInput
            testID="global-search-input"
            autoFocus
            placeholder="Name, phone, loan number, receipt"
            placeholderTextColor={c.onSurfaceTertiary}
            value={q}
            onChangeText={runSearch}
            style={{ flex: 1, color: c.onSurface, paddingVertical: 12, paddingHorizontal: 8 }}
          />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: 100 }}>
        {q.length >= 2 && !hasResults && <EmptyState icon="search-outline" title="No results" subtitle="Try different keywords" />}
        {results.customers.length > 0 && (
          <>
            <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', marginTop: 8, marginBottom: 8 }}>Customers</Text>
            {results.customers.map(x => (
              <Card key={x.id} onPress={() => router.push(`/customer/${x.id}`)} style={{ marginBottom: 6 }} testID={`search-cust-${x.id}`}>
                <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: '500' }}>{x.name}</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>{x.customerCode} • {x.phone}</Text>
              </Card>
            ))}
          </>
        )}
        {results.loans.length > 0 && (
          <>
            <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', marginTop: 12, marginBottom: 8 }}>Loans</Text>
            {results.loans.map(x => (
              <Card key={x.id} onPress={() => router.push(`/loan/${x.id}`)} style={{ marginBottom: 6 }} testID={`search-loan-${x.id}`}>
                <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: '500' }}>{x.loanNumber}</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>Balance {formatCurrency(x.balanceAmount)} • {x.status}</Text>
              </Card>
            ))}
          </>
        )}
        {results.payments.length > 0 && (
          <>
            <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', marginTop: 12, marginBottom: 8 }}>Receipts</Text>
            {results.payments.map(x => (
              <Card key={x.id} style={{ marginBottom: 6 }} testID={`search-pay-${x.id}`}>
                <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: '500' }}>{x.receiptNumber}</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>{formatCurrency(x.amount)} • {x.paymentMethod}</Text>
              </Card>
            ))}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
