import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Input, Button, Card } from '@/src/components/ui';
import { getAllSettings, setSetting } from '@/src/db';

export default function Settings() {
  const { c, mode, setMode } = useTheme();
  const [org, setOrg] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [address, setAddress] = useState('');
  const [footer, setFooter] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getAllSettings().then(s => {
      setOrg(s.organizationName || '');
      setPhone(s.phone || '');
      setWhatsapp(s.whatsapp || '');
      setAddress(s.address || '');
      setFooter(s.receiptFooter || '');
    });
  }, []);

  const save = async () => {
    await Promise.all([
      setSetting('organizationName', org),
      setSetting('phone', phone),
      setSetting('whatsapp', whatsapp),
      setSetting('address', address),
      setSetting('receiptFooter', footer),
    ]);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Screen title="Settings" showBack>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}>
        <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Organization</Text>
        <Card style={{ marginBottom: spacing.md }}>
          <Input label="App / Organization Name" value={org} onChangeText={setOrg} testID="input-org-name" />
          <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" testID="input-org-phone" />
          <Input label="WhatsApp" value={whatsapp} onChangeText={setWhatsapp} keyboardType="phone-pad" testID="input-org-whatsapp" />
          <Input label="Address" value={address} onChangeText={setAddress} multiline testID="input-org-address" />
          <Input label="Receipt Footer" value={footer} onChangeText={setFooter} multiline testID="input-receipt-footer" />
        </Card>

        <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Appearance</Text>
        <Card style={{ marginBottom: spacing.md }}>
          <Text style={{ color: c.onSurface, fontSize: 14, marginBottom: 8 }}>Theme</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['light', 'dark', 'system'] as const).map(m => (
              <Pressable key={m} testID={`theme-${m}`} onPress={() => setMode(m)} style={{
                flex: 1, paddingVertical: 12, borderRadius: radius.md, alignItems: 'center',
                backgroundColor: mode === m ? c.brandPrimary : c.surfaceSecondary,
                borderWidth: 1, borderColor: mode === m ? c.brandPrimary : c.border,
              }}>
                <Text style={{ color: mode === m ? c.onBrandPrimary : c.onSurface, fontSize: 13, fontWeight: '500', textTransform: 'capitalize' }}>{m}</Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <Button label={saved ? 'Saved ✓' : 'Save Settings'} onPress={save} testID="save-settings-btn" />
      </ScrollView>
    </Screen>
  );
}
