import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Image } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Customer, Loan, Payment, getCustomer, getLoansByCustomer, listPayments, getSetting, listTemplates } from '@/src/db';
import { formatCurrency, formatDate } from '@/src/utils/format';
import { Screen, Card, Button, Row, Badge, Loader } from '@/src/components/ui';
import { openWhatsApp, openTel, interpolate, buildVarsFromLoan } from '@/src/utils/whatsapp';

export default function CustomerDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [org, setOrg] = useState('Amanah Finance');

  const load = useCallback(async () => {
    if (!id) return;
    const cust = await getCustomer(id);
    setCustomer(cust);
    const l = await getLoansByCustomer(id);
    setLoans(l);
    const payArrays = await Promise.all(l.map(x => listPayments(x.id)));
    setPayments(payArrays.flat());
    const o = await getSetting('organizationName');
    if (o) setOrg(o);
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!customer) return <Loader />;

  const activeLoans = loans.filter(l => l.status === 'active');
  const totalOutstanding = activeLoans.reduce((s, l) => s + l.balanceAmount, 0);
  const totalBorrowed = loans.reduce((s, l) => s + l.principalAmount, 0);
  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);

  const sendWhatsApp = async () => {
    if (!customer.whatsappNumber && !customer.phone) return;
    const templates = await listTemplates();
    const dueTpl = templates.find(t => t.category === 'Due Reminder');
    const loan = activeLoans[0];
    const body = dueTpl ? interpolate(dueTpl.body, buildVarsFromLoan(customer, loan, undefined, org)) : `Assalamu Alaikum ${customer.name}`;
    openWhatsApp(customer.whatsappNumber || customer.phone!, body);
  };

  return (
    <Screen title="Customer" showBack right={
      <Pressable testID="edit-customer" onPress={() => router.push(`/customer/new?id=${customer.id}`)}><Ionicons name="pencil" size={20} color={c.onSurface} /></Pressable>
    }>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
        <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: c.brandSecondary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm, overflow: 'hidden' }}>
            {customer.photo ? (
              <Image source={{ uri: customer.photo }} style={{ width: '100%', height: '100%' }} />
            ) : (
              <Text style={{ color: c.onBrandSecondary, fontSize: 28, fontWeight: '600' }}>{customer.name.charAt(0).toUpperCase()}</Text>
            )}
          </View>
          <Text style={{ color: c.onSurface, fontSize: 20, fontWeight: '600' }}>{customer.name}</Text>
          <Text style={{ color: c.onSurfaceTertiary, fontSize: 13, marginTop: 2 }}>{customer.customerCode}</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          {customer.phone && <Button label="Call" icon="call" variant="secondary" onPress={() => openTel(customer.phone!)} style={{ flex: 1 }} testID="call-btn" />}
          {(customer.whatsappNumber || customer.phone) && <Button label="WhatsApp" icon="logo-whatsapp" variant="primary" onPress={sendWhatsApp} style={{ flex: 1 }} testID="whatsapp-btn" />}
        </View>

        <Card style={{ marginBottom: spacing.md }}>
          <Row label="Phone" value={customer.phone || '-'} />
          <Row label="WhatsApp" value={customer.whatsappNumber || customer.phone || '-'} />
          <Row label="Occupation" value={customer.occupation || '-'} />
          <Row label="Address" value={customer.address || '-'} />
          {customer.notes ? <Row label="Notes" value={customer.notes} /> : null}
        </Card>

        <Card style={{ marginBottom: spacing.md }}>
          <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '600', marginBottom: spacing.sm }}>Statement</Text>
          <Row label="Total Borrowed" value={formatCurrency(totalBorrowed)} />
          <Row label="Total Paid" value={formatCurrency(totalPaid)} />
          <Row label="Outstanding" value={formatCurrency(totalOutstanding)} />
          <Row label="Loans" value={`${loans.length} (${activeLoans.length} active)`} />
        </Card>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
          <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: '600' }}>Loans</Text>
          <Pressable testID="new-loan-for-customer" onPress={() => router.push(`/loan/new?customerId=${customer.id}`)}>
            <Text style={{ color: c.brandPrimary, fontSize: 13 }}>+ New Loan</Text>
          </Pressable>
        </View>
        {loans.map(l => (
          <Card key={l.id} onPress={() => router.push(`/loan/${l.id}`)} style={{ marginBottom: spacing.sm }} testID={`loan-${l.id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: '500' }}>{l.loanNumber}</Text>
              <Badge label={l.status} tone={l.status === 'active' ? 'brand' : l.status === 'completed' ? 'success' : 'neutral'} />
            </View>
            <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 4 }}>Principal {formatCurrency(l.principalAmount)} • Balance {formatCurrency(l.balanceAmount)}</Text>
            <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>Due {formatDate(l.dueDate)}</Text>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
