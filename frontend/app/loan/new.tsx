import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Modal, FlatList } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Input, Button, Card } from '@/src/components/ui';
import { Customer, listCustomers, createLoan, getAllSettings, getCustomer } from '@/src/db';
import { generateAgreementHtml, printOrShareHtml } from '@/src/utils/pdf';

export default function NewLoan() {
  const { customerId: preselectedId } = useLocalSearchParams<{ customerId?: string }>();
  const { c } = useTheme();
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [guarantor, setGuarantor] = useState('');
  const [guarantorPhone, setGuarantorPhone] = useState('');
  const [months, setMonths] = useState('6');
  const [lang, setLang] = useState<'en' | 'ml'>('en');
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    listCustomers().then(setCustomers);
    if (preselectedId) getCustomer(preselectedId).then(c => c && setCustomer(c));
  }, [preselectedId]);

  const save = async () => {
    const amt = parseFloat(amount);
    if (!customer || !amt || amt <= 0) return;
    const now = new Date();
    const due = new Date(now.getTime() + (parseInt(months, 10) || 6) * 30 * 24 * 3600 * 1000);
    const loan = await createLoan({
      customerId: customer.id, principalAmount: amt,
      issueDate: now.toISOString(), dueDate: due.toISOString(),
      purpose, guarantor, guarantorPhone, agreementLanguage: lang,
    });
    // auto-generate agreement PDF
    try {
      const settings = await getAllSettings();
      const html = generateAgreementHtml(loan, customer, { name: settings.organizationName || 'Amanah Finance', address: settings.address, phone: settings.phone }, lang);
      await printOrShareHtml(html, `Agreement-${loan.loanNumber}.pdf`);
    } catch {}
    router.replace(`/loan/${loan.id}`);
  };

  return (
    <Screen title="New Loan" showBack>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}>
        <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, marginBottom: 6 }}>Customer *</Text>
        <Pressable
          testID="pick-customer-btn"
          onPress={() => setPickerOpen(true)}
          style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.md, padding: 14, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}
        >
          <Text style={{ color: customer ? c.onSurface : c.onSurfaceTertiary, fontSize: 15 }}>{customer ? `${customer.name} • ${customer.customerCode}` : 'Select customer'}</Text>
          <Ionicons name="chevron-down" size={18} color={c.onSurfaceTertiary} />
        </Pressable>

        <Input label="Principal Amount (₹) *" value={amount} onChangeText={setAmount} placeholder="0" keyboardType="numeric" testID="input-amount" />
        <Input label="Repayment Period (months)" value={months} onChangeText={setMonths} placeholder="6" keyboardType="numeric" testID="input-months" />
        <Input label="Purpose" value={purpose} onChangeText={setPurpose} placeholder="e.g. Medical, Business" testID="input-purpose" />
        <Input label="Guarantor Name" value={guarantor} onChangeText={setGuarantor} testID="input-guarantor" />
        <Input label="Guarantor Phone" value={guarantorPhone} onChangeText={setGuarantorPhone} keyboardType="phone-pad" testID="input-guarantor-phone" />

        <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, marginBottom: 6 }}>Agreement Language</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: spacing.md }}>
          {(['en', 'ml'] as const).map(l => (
            <Pressable key={l} testID={`lang-${l}`} onPress={() => setLang(l)} style={{
              paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill,
              backgroundColor: lang === l ? c.brandPrimary : c.surfaceSecondary,
              borderWidth: 1, borderColor: lang === l ? c.brandPrimary : c.border,
            }}>
              <Text style={{ color: lang === l ? c.onBrandPrimary : c.onSurface, fontSize: 13, fontWeight: '500' }}>{l === 'en' ? 'English' : 'മലയാളം Malayalam'}</Text>
            </Pressable>
          ))}
        </View>

        <Button label="Save & Generate Agreement" onPress={save} testID="save-loan-btn" />
      </ScrollView>

      <Modal visible={pickerOpen} animationType="slide" transparent onRequestClose={() => setPickerOpen(false)}>
        <Pressable onPress={() => setPickerOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: c.surface, marginTop: 'auto', borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '75%' }}>
            <View style={{ padding: spacing.md, borderBottomWidth: 1, borderBottomColor: c.divider }}>
              <Text style={{ color: c.onSurface, fontSize: 17, fontWeight: '600' }}>Select Customer</Text>
            </View>
            <FlatList
              data={customers}
              keyExtractor={(i) => i.id}
              renderItem={({ item }) => (
                <Pressable
                  testID={`picker-cust-${item.id}`}
                  onPress={() => { setCustomer(item); setPickerOpen(false); }}
                  style={({ pressed }) => ({ paddingHorizontal: spacing.md, paddingVertical: 14, backgroundColor: pressed ? c.surfaceSecondary : 'transparent' })}
                >
                  <Text style={{ color: c.onSurface, fontSize: 15 }}>{item.name}</Text>
                  <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>{item.customerCode} • {item.phone}</Text>
                </Pressable>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
