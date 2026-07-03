import React, { useEffect, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme, spacing } from '@/src/theme';
import { Screen, Input, Button } from '@/src/components/ui';
import { getCustomer, upsertCustomer } from '@/src/db';

export default function NewCustomer() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [address, setAddress] = useState('');
  const [occupation, setOccupation] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (id) getCustomer(id).then(c => {
      if (c) {
        setName(c.name); setPhone(c.phone || ''); setWhatsappNumber(c.whatsappNumber || '');
        setAddress(c.address || ''); setOccupation(c.occupation || ''); setNotes(c.notes || '');
      }
    });
  }, [id]);

  const save = async () => {
    if (!name.trim()) return;
    await upsertCustomer({ id, name: name.trim(), phone: phone.trim(), whatsappNumber: whatsappNumber.trim() || phone.trim(), address, occupation, notes });
    router.back();
  };

  return (
    <Screen title={id ? 'Edit Customer' : 'New Customer'} showBack>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}>
        <Input label="Full Name *" value={name} onChangeText={setName} placeholder="e.g. Abdul Rahman" testID="input-name" />
        <Input label="Phone" value={phone} onChangeText={setPhone} placeholder="+91..." keyboardType="phone-pad" testID="input-phone" />
        <Input label="WhatsApp (if different)" value={whatsappNumber} onChangeText={setWhatsappNumber} placeholder="+91..." keyboardType="phone-pad" testID="input-whatsapp" />
        <Input label="Occupation" value={occupation} onChangeText={setOccupation} placeholder="e.g. Shopkeeper" testID="input-occupation" />
        <Input label="Address" value={address} onChangeText={setAddress} placeholder="Full address" multiline testID="input-address" />
        <Input label="Notes" value={notes} onChangeText={setNotes} placeholder="Additional notes" multiline testID="input-notes" />
        <Button label={id ? 'Update Customer' : 'Save Customer'} onPress={save} testID="save-customer-btn" />
      </ScrollView>
    </Screen>
  );
}
