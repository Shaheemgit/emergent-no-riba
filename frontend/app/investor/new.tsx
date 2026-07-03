import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { spacing } from '@/src/theme';
import { Screen, Input, Button } from '@/src/components/ui';
import { upsertInvestor, createInvestorTx } from '@/src/db';

export default function NewInvestor() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [amount, setAmount] = useState('');

  const save = async () => {
    if (!name.trim()) return;
    const inv = await upsertInvestor({ name: name.trim(), phone, address });
    const amt = parseFloat(amount);
    if (amt && amt > 0) {
      await createInvestorTx({ investorId: inv.id, amount: amt, transactionType: 'investment', remarks: 'Initial contribution' });
    }
    router.back();
  };

  return (
    <Screen title="New Investor" showBack>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}>
        <Input label="Investor Name *" value={name} onChangeText={setName} testID="input-inv-name" />
        <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" testID="input-inv-phone" />
        <Input label="Address" value={address} onChangeText={setAddress} multiline testID="input-inv-address" />
        <Input label="Initial Contribution (₹)" value={amount} onChangeText={setAmount} keyboardType="numeric" testID="input-inv-amount" />
        <Button label="Save Investor" onPress={save} testID="save-investor-btn" />
      </ScrollView>
    </Screen>
  );
}
