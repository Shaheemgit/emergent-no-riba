import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Modal, Pressable } from 'react-native';
import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Card, Row, Button, Input, Loader } from '@/src/components/ui';
import { Investor, InvestorTx, getInvestor, listInvestorTx, createInvestorTx } from '@/src/db';
import { formatCurrency, formatDate } from '@/src/utils/format';

export default function InvestorDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const [investor, setInvestor] = useState<Investor | null>(null);
  const [txs, setTxs] = useState<InvestorTx[]>([]);
  const [open, setOpen] = useState<'investment' | 'withdrawal' | null>(null);
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setInvestor(await getInvestor(id));
    setTxs(await listInvestorTx(id));
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const submit = async () => {
    if (!investor || !open) return;
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return;
    await createInvestorTx({ investorId: investor.id, amount: amt, transactionType: open, remarks });
    setOpen(null); setAmount(''); setRemarks('');
    load();
  };

  if (!investor) return <Loader />;

  return (
    <Screen title={investor.name} showBack>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}>
        <Card style={{ marginBottom: spacing.md, backgroundColor: c.brandPrimary }}>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>Current Balance</Text>
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '600', marginTop: 4 }}>{formatCurrency(investor.contribution)}</Text>
        </Card>
        <Card style={{ marginBottom: spacing.md }}>
          <Row label="Phone" value={investor.phone || '-'} />
          <Row label="Address" value={investor.address || '-'} />
        </Card>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          <Button label="Add Investment" icon="arrow-down-circle" variant="primary" onPress={() => setOpen('investment')} style={{ flex: 1 }} testID="add-investment-btn" />
          <Button label="Withdraw" icon="arrow-up-circle" variant="secondary" onPress={() => setOpen('withdrawal')} style={{ flex: 1 }} testID="withdraw-btn" />
        </View>
        <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: '600', marginBottom: spacing.sm }}>Transaction History</Text>
        {txs.length === 0 ? (
          <Text style={{ color: c.onSurfaceTertiary, textAlign: 'center', paddingVertical: spacing.md }}>No transactions</Text>
        ) : txs.map(t => (
          <Card key={t.id} style={{ marginBottom: spacing.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: '500' }}>{t.transactionType === 'investment' ? 'Investment' : 'Withdrawal'}</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>{formatDate(t.transactionDate)}{t.remarks ? ` • ${t.remarks}` : ''}</Text>
              </View>
              <Text style={{ color: t.transactionType === 'investment' ? c.success : c.error, fontSize: 15, fontWeight: '600' }}>
                {t.transactionType === 'investment' ? '+' : '-'}{formatCurrency(t.amount)}
              </Text>
            </View>
          </Card>
        ))}
      </ScrollView>

      <Modal visible={!!open} transparent animationType="slide" onRequestClose={() => setOpen(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={() => setOpen(null)}>
          <Pressable onPress={() => {}} style={{ marginTop: 'auto', backgroundColor: c.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.md }}>
            <Text style={{ color: c.onSurface, fontSize: 18, fontWeight: '600', marginBottom: spacing.md }}>{open === 'investment' ? 'Add Investment' : 'Withdraw Funds'}</Text>
            <Input label="Amount (₹)" value={amount} onChangeText={setAmount} keyboardType="numeric" testID="input-tx-amount" />
            <Input label="Remarks" value={remarks} onChangeText={setRemarks} testID="input-tx-remarks" />
            <Button label="Confirm" onPress={submit} testID="confirm-tx-btn" />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
