import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Modal, FlatList } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Input, Button } from '@/src/components/ui';
import { Loan, listLoans, getLoan, getCustomer, createPayment, getAllSettings, listTemplates } from '@/src/db';
import { formatCurrency } from '@/src/utils/format';
import { generateReceiptHtml, printOrShareHtml } from '@/src/utils/pdf';
import { openWhatsApp, interpolate, buildVarsFromLoan } from '@/src/utils/whatsapp';

const METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'];

export default function NewPayment() {
  const { loanId: preLoanId } = useLocalSearchParams<{ loanId?: string }>();
  const { c } = useTheme();
  const router = useRouter();
  const [loans, setLoans] = useState<Array<Loan & { customerName?: string }>>([]);
  const [loan, setLoan] = useState<Loan | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [remarks, setRemarks] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    (async () => {
      const active = await listLoans('active');
      const enriched = await Promise.all(active.map(async l => {
        const cust = await getCustomer(l.customerId);
        return { ...l, customerName: cust?.name };
      }));
      setLoans(enriched);
      if (preLoanId) {
        const l = await getLoan(preLoanId);
        if (l) {
          setLoan(l);
          const cust = await getCustomer(l.customerId);
          setCustomerName(cust?.name || '');
        }
      }
    })();
  }, [preLoanId]);

  const save = async () => {
    const amt = parseFloat(amount);
    if (!loan || !amt || amt <= 0) return;
    const payment = await createPayment({ loanId: loan.id, amount: amt, paymentMethod: method, remarks });
    // Fetch updated loan to get new balance
    const updated = await getLoan(loan.id);
    const cust = await getCustomer(loan.customerId);
    const settings = await getAllSettings();
    if (updated && cust) {
      const html = generateReceiptHtml(payment, updated, cust, {
        name: settings.organizationName || 'Amanah Finance',
        address: settings.address, phone: settings.phone, receiptFooter: settings.receiptFooter,
      });
      try { await printOrShareHtml(html, `Receipt-${payment.receiptNumber}.pdf`); } catch {}
      // Send WhatsApp confirmation
      if (cust.whatsappNumber || cust.phone) {
        const templates = await listTemplates();
        const tpl = templates.find(t => t.category === 'Payment Received');
        if (tpl) {
          const body = interpolate(tpl.body, buildVarsFromLoan(cust, updated, payment, settings.organizationName));
          setTimeout(() => openWhatsApp(cust.whatsappNumber || cust.phone!, body), 800);
        }
      }
    }
    router.back();
  };

  return (
    <Screen title="Record Payment" showBack>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}>
        <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, marginBottom: 6 }}>Loan *</Text>
        <Pressable
          testID="pick-loan-btn"
          onPress={() => setPickerOpen(true)}
          style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.md, padding: 14, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: loan ? c.onSurface : c.onSurfaceTertiary, fontSize: 15 }}>{loan ? `${customerName} • ${loan.loanNumber}` : 'Select active loan'}</Text>
            {loan && <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>Balance: {formatCurrency(loan.balanceAmount)}</Text>}
          </View>
          <Ionicons name="chevron-down" size={18} color={c.onSurfaceTertiary} />
        </Pressable>

        <Input label="Amount (₹) *" value={amount} onChangeText={setAmount} placeholder="0" keyboardType="numeric" testID="input-payment-amount" />

        <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, marginBottom: 6 }}>Method</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.md }}>
          {METHODS.map(m => (
            <Pressable key={m} testID={`method-${m}`} onPress={() => setMethod(m)} style={{
              paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill,
              backgroundColor: method === m ? c.brandPrimary : c.surfaceSecondary,
              borderWidth: 1, borderColor: method === m ? c.brandPrimary : c.border,
            }}>
              <Text style={{ color: method === m ? c.onBrandPrimary : c.onSurface, fontSize: 13 }}>{m}</Text>
            </Pressable>
          ))}
        </View>

        <Input label="Remarks" value={remarks} onChangeText={setRemarks} placeholder="Optional" multiline testID="input-remarks" />

        <Button label="Record Payment & Generate Receipt" onPress={save} testID="save-payment-btn" />
      </ScrollView>

      <Modal visible={pickerOpen} animationType="slide" transparent onRequestClose={() => setPickerOpen(false)}>
        <Pressable onPress={() => setPickerOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: c.surface, marginTop: 'auto', borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '75%' }}>
            <View style={{ padding: spacing.md, borderBottomWidth: 1, borderBottomColor: c.divider }}>
              <Text style={{ color: c.onSurface, fontSize: 17, fontWeight: '600' }}>Select Loan</Text>
            </View>
            <FlatList
              data={loans}
              keyExtractor={(i) => i.id}
              renderItem={({ item }) => (
                <Pressable
                  testID={`picker-loan-${item.id}`}
                  onPress={() => { setLoan(item); setCustomerName(item.customerName || ''); setPickerOpen(false); }}
                  style={({ pressed }) => ({ paddingHorizontal: spacing.md, paddingVertical: 14, backgroundColor: pressed ? c.surfaceSecondary : 'transparent' })}
                >
                  <Text style={{ color: c.onSurface, fontSize: 15 }}>{item.customerName}</Text>
                  <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>{item.loanNumber} • Balance {formatCurrency(item.balanceAmount)}</Text>
                </Pressable>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
