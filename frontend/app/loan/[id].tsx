import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Card, Button, Row, Badge, Loader } from '@/src/components/ui';
import { Loan, Customer, Payment, getLoan, getCustomer, listPayments, getAllSettings, listTemplates } from '@/src/db';
import { formatCurrency, formatDate, isOverdue } from '@/src/utils/format';
import { generateAgreementHtml, printOrShareHtml } from '@/src/utils/pdf';
import { openWhatsApp, interpolate, buildVarsFromLoan } from '@/src/utils/whatsapp';

export default function LoanDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const router = useRouter();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!id) return;
    const l = await getLoan(id);
    setLoan(l);
    if (l) {
      const cust = await getCustomer(l.customerId);
      setCustomer(cust);
      const p = await listPayments(l.id);
      setPayments(p);
    }
    setSettings(await getAllSettings());
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!loan || !customer) return <Loader />;

  const paid = loan.principalAmount - loan.balanceAmount;
  const pct = loan.principalAmount > 0 ? Math.min(100, (paid / loan.principalAmount) * 100) : 0;
  const overdue = loan.status === 'active' && isOverdue(loan.dueDate);

  const generateAgreement = async () => {
    const html = generateAgreementHtml(loan, customer, { name: settings.organizationName || 'Amanah Finance', address: settings.address, phone: settings.phone }, (loan.agreementLanguage as any) || 'en');
    await printOrShareHtml(html, `Agreement-${loan.loanNumber}.pdf`);
  };

  const sendReminder = async () => {
    if (!customer.whatsappNumber && !customer.phone) return;
    const templates = await listTemplates();
    const tpl = templates.find(t => t.category === (overdue ? 'Overdue Reminder' : 'Due Reminder'));
    const body = tpl ? interpolate(tpl.body, buildVarsFromLoan(customer, loan, undefined, settings.organizationName)) : `Assalamu Alaikum ${customer.name}`;
    openWhatsApp(customer.whatsappNumber || customer.phone!, body);
  };

  return (
    <Screen title={`Loan ${loan.loanNumber}`} showBack>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}>
        <Card style={{ marginBottom: spacing.md, backgroundColor: c.brandPrimary }}>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>Outstanding Balance</Text>
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '600', marginTop: 4 }}>{formatCurrency(loan.balanceAmount)}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 }}>of {formatCurrency(loan.principalAmount)} principal</Text>
          <View style={{ marginTop: 12, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}>
            <View style={{ width: `${pct}%`, height: '100%', backgroundColor: '#fff' }} />
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 6 }}>{pct.toFixed(0)}% paid</Text>
        </Card>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          <Button label="Record Payment" icon="cash" variant="primary" onPress={() => router.push(`/payment/new?loanId=${loan.id}`)} style={{ flex: 1 }} testID="record-payment-btn" />
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          <Button label="Agreement PDF" icon="document-text" variant="secondary" onPress={generateAgreement} style={{ flex: 1 }} testID="agreement-btn" />
          <Button label="Send Reminder" icon="logo-whatsapp" variant="secondary" onPress={sendReminder} style={{ flex: 1 }} testID="reminder-btn" />
        </View>

        <Card style={{ marginBottom: spacing.md }}>
          <Pressable onPress={() => router.push(`/customer/${customer.id}`)} style={{ flexDirection: 'row', alignItems: 'center', paddingBottom: 8 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.brandSecondary, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
              <Text style={{ color: c.onBrandSecondary, fontWeight: '600' }}>{customer.name.charAt(0)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '500' }}>{customer.name}</Text>
              <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>{customer.phone}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.onSurfaceTertiary} />
          </Pressable>
          <Row label="Issue Date" value={formatDate(loan.issueDate)} />
          <Row label="Due Date" value={formatDate(loan.dueDate)} />
          <Row label="Status" value={overdue ? 'Overdue' : loan.status} />
          {loan.purpose ? <Row label="Purpose" value={loan.purpose} /> : null}
          {loan.guarantor ? <Row label="Guarantor" value={`${loan.guarantor}${loan.guarantorPhone ? ' • ' + loan.guarantorPhone : ''}`} /> : null}
        </Card>

        <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: '600', marginBottom: spacing.sm }}>Payment History</Text>
        {payments.length === 0 ? (
          <Text style={{ color: c.onSurfaceTertiary, fontSize: 13, textAlign: 'center', paddingVertical: spacing.md }}>No payments yet</Text>
        ) : payments.map(p => (
          <Card key={p.id} style={{ marginBottom: spacing.sm }} testID={`payment-${p.id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: '500' }}>{p.receiptNumber}</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>{formatDate(p.paymentDate)} • {p.paymentMethod}</Text>
              </View>
              <Text style={{ color: c.brandPrimary, fontSize: 15, fontWeight: '600' }}>{formatCurrency(p.amount)}</Text>
            </View>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
