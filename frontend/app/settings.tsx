import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Platform, Linking, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Input, Button, Card } from '@/src/components/ui';
import { getAllSettings, setSetting } from '@/src/db';
import { importOriginalData } from '@/src/db/import';
import { requestPermissions, rescheduleDueReminders, cancelAllReminders, getScheduledCount } from '@/src/utils/notifications';

export default function Settings() {
  const { c, mode, setMode } = useTheme();
  const [org, setOrg] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [address, setAddress] = useState('');
  const [footer, setFooter] = useState('');
  const [saved, setSaved] = useState(false);
  const [notifsEnabled, setNotifsEnabled] = useState(false);
  const [scheduled, setScheduled] = useState(0);
  const [refreshingRem, setRefreshingRem] = useState(false);
  const [permDenied, setPermDenied] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);
  const [confirmImport, setConfirmImport] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getAllSettings();
      setOrg(s.organizationName || '');
      setPhone(s.phone || '');
      setWhatsapp(s.whatsapp || '');
      setAddress(s.address || '');
      setFooter(s.receiptFooter || '');
      setNotifsEnabled(s.notificationsEnabled === '1');
      setScheduled(await getScheduledCount());
    })();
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

  const toggleNotifs = async (v: boolean) => {
    if (v) {
      const { granted, canAskAgain } = await requestPermissions();
      if (!granted) {
        setPermDenied(true);
        if (!canAskAgain) {
          // guidance shown in UI; button opens settings
        }
        return;
      }
      setPermDenied(false);
      await setSetting('notificationsEnabled', '1');
      setNotifsEnabled(true);
      const count = await rescheduleDueReminders();
      setScheduled(count);
    } else {
      await setSetting('notificationsEnabled', '0');
      setNotifsEnabled(false);
      await cancelAllReminders();
      setScheduled(0);
    }
  };

  const refreshReminders = async () => {
    setRefreshingRem(true);
    const count = await rescheduleDueReminders();
    setScheduled(count);
    setRefreshingRem(false);
  };

  const runImport = async () => {
    setConfirmImport(false);
    setImporting(true);
    setImportResult(null);
    try {
      const r = await importOriginalData();
      setImportResult(`Imported ${r.customers} customers, ${r.investors} investors, ${r.loans} loans, ${r.payments} payments`);
    } catch (e: any) {
      setImportResult('Import failed: ' + (e?.message || 'unknown'));
    } finally {
      setImporting(false);
    }
  };

  const isWeb = Platform.OS === 'web';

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

        <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Data Import</Text>
        <Card style={{ marginBottom: spacing.md }}>
          <View style={{ marginBottom: 12 }}>
            <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '500' }}>Original Ledger (Excel Snapshot)</Text>
            <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 4, lineHeight: 18 }}>
              Replaces current data with 23 borrowers, 24 loans, 3 investors and 29 payments imported from
              your <Text style={{ fontWeight: '500' }}>പലിശരഹിത വായ്പ</Text> spreadsheet
              (Fund ₹3,39,500 • Outstanding ₹3,30,800).
            </Text>
          </View>
          <Button
            label={importing ? 'Importing…' : 'Import Original Ledger'}
            icon="cloud-download-outline"
            variant="secondary"
            onPress={() => setConfirmImport(true)}
            disabled={importing}
            testID="import-original-btn"
          />
          {importResult && (
            <Text testID="import-result" style={{ color: importResult.startsWith('Imported') ? c.success : c.error, fontSize: 12, marginTop: 10, textAlign: 'center' }}>{importResult}</Text>
          )}
        </Card>

        <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>Notifications</Text>
        <Card style={{ marginBottom: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 }}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '500' }}>Due Date Reminders</Text>
              <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>Local alerts 3 days before due, on due date, and daily for overdue loans.</Text>
            </View>
            <Pressable
              testID="notif-toggle"
              disabled={isWeb}
              onPress={() => toggleNotifs(!notifsEnabled)}
              style={{
                width: 52, height: 30, borderRadius: 15, padding: 3,
                backgroundColor: notifsEnabled ? c.brandPrimary : c.surfaceTertiary,
                opacity: isWeb ? 0.4 : 1,
                justifyContent: 'center',
              }}
            >
              <View style={{
                width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff',
                alignSelf: notifsEnabled ? 'flex-end' : 'flex-start',
              }} />
            </Pressable>
          </View>

          {isWeb && (
            <Text style={{ color: c.warning, fontSize: 11, marginTop: 8 }}>
              Notifications require a development build on a real device. Not supported in web preview.
            </Text>
          )}

          {permDenied && !isWeb && (
            <View style={{ marginTop: 12, padding: 12, backgroundColor: c.surfaceSecondary, borderRadius: radius.sm }}>
              <Text style={{ color: c.onSurface, fontSize: 13, marginBottom: 8 }}>Notification permission is required.</Text>
              <Button label="Open Settings" variant="secondary" icon="settings-outline" onPress={() => Linking.openSettings()} testID="open-settings-btn" />
            </View>
          )}

          {notifsEnabled && !isWeb && (
            <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.divider, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ color: c.onSurface, fontSize: 13 }}>{scheduled} reminder{scheduled !== 1 ? 's' : ''} scheduled</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 11, marginTop: 2 }}>Refresh after adding or paying loans</Text>
              </View>
              <Pressable testID="refresh-reminders-btn" onPress={refreshReminders} disabled={refreshingRem} style={({ pressed }) => ({
                paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill,
                backgroundColor: c.brandSecondary, opacity: pressed || refreshingRem ? 0.6 : 1,
                flexDirection: 'row', alignItems: 'center', gap: 6,
              })}>
                <Ionicons name="refresh" size={14} color={c.onBrandSecondary} />
                <Text style={{ color: c.onBrandSecondary, fontSize: 12, fontWeight: '500' }}>{refreshingRem ? 'Refreshing…' : 'Refresh'}</Text>
              </Pressable>
            </View>
          )}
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

      {/* Confirm import modal */}
      {confirmImport && (
        <Pressable style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: spacing.md }} onPress={() => setConfirmImport(false)}>
          <Pressable onPress={() => {}} style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.lg, width: '100%', maxWidth: 400 }}>
            <Text style={{ color: c.onSurface, fontSize: 18, fontWeight: '600', marginBottom: 8 }}>Replace all data?</Text>
            <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, lineHeight: 20, marginBottom: spacing.md }}>
              This will delete all existing customers, loans, investors and payments and load the original ledger from your Excel file.
              WhatsApp templates and settings are kept. This cannot be undone.
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button label="Cancel" variant="ghost" onPress={() => setConfirmImport(false)} style={{ flex: 1 }} testID="cancel-import-btn" />
              <Button label="Replace & Import" variant="danger" onPress={runImport} style={{ flex: 1 }} testID="confirm-import-btn" />
            </View>
          </Pressable>
        </Pressable>
      )}
    </Screen>
  );
}
