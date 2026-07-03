import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Card, Button, EmptyState } from '@/src/components/ui';
import { listLoans, getCustomer, Customer, Loan, listTemplates, getSetting } from '@/src/db';
import { formatCurrency, formatDate, isOverdue, daysBetween } from '@/src/utils/format';
import { openWhatsApp, interpolate, buildVarsFromLoan } from '@/src/utils/whatsapp';

type Filter = 'today' | 'week' | 'overdue' | 'all_active';

export default function BulkWhatsApp() {
  const { c } = useTheme();
  const [filter, setFilter] = useState<Filter>('overdue');
  const [items, setItems] = useState<Array<{ loan: Loan; customer: Customer }>>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [org, setOrg] = useState('Amanah Finance');

  const load = useCallback(async () => {
    const org = await getSetting('organizationName');
    if (org) setOrg(org);
    const active = await listLoans('active');
    const now = Date.now();
    const filtered = active.filter(l => {
      if (filter === 'overdue') return isOverdue(l.dueDate);
      if (filter === 'today') return new Date(l.dueDate).toDateString() === new Date().toDateString();
      if (filter === 'week') { const d = daysBetween(new Date().toISOString(), l.dueDate); return d >= 0 && d <= 7; }
      return true;
    });
    const enriched = await Promise.all(filtered.map(async l => {
      const cust = await getCustomer(l.customerId);
      return { loan: l, customer: cust! };
    }));
    const withPhone = enriched.filter(x => x.customer && (x.customer.whatsappNumber || x.customer.phone));
    setItems(withPhone);
    setSelected(Object.fromEntries(withPhone.map(x => [x.loan.id, true])));
  }, [filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const send = async () => {
    const templates = await listTemplates();
    const overdueTpl = templates.find(t => t.category === 'Overdue Reminder');
    const dueTpl = templates.find(t => t.category === 'Due Reminder');
    const toSend = items.filter(x => selected[x.loan.id]);
    for (const item of toSend) {
      const tpl = isOverdue(item.loan.dueDate) ? overdueTpl : dueTpl;
      if (!tpl) continue;
      const body = interpolate(tpl.body, buildVarsFromLoan(item.customer, item.loan, undefined, org));
      await openWhatsApp(item.customer.whatsappNumber || item.customer.phone!, body);
      await new Promise(r => setTimeout(r, 400));
    }
  };

  const selectedCount = Object.values(selected).filter(Boolean).length;
  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'today', label: 'Today' }, { key: 'week', label: 'This Week' },
    { key: 'overdue', label: 'Overdue' }, { key: 'all_active', label: 'All Active' },
  ];

  return (
    <Screen title="Bulk WhatsApp" showBack>
      <View style={{ height: 56, justifyContent: 'center' }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.md, gap: 8, alignItems: 'center' }}>
          {FILTERS.map(f => {
            const s = filter === f.key;
            return (
              <Pressable key={f.key} testID={`bulk-chip-${f.key}`} onPress={() => setFilter(f.key)} style={{
                height: 36, paddingHorizontal: 16, borderRadius: radius.pill,
                backgroundColor: s ? c.brandPrimary : c.surfaceSecondary,
                borderWidth: 1, borderColor: s ? c.brandPrimary : c.border,
                alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <Text style={{ color: s ? c.onBrandPrimary : c.onSurface, fontSize: 13, fontWeight: '500' }}>{f.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: 140 }}>
        {items.length === 0 ? (
          <EmptyState icon="chatbubbles-outline" title="No customers to remind" subtitle="Try a different filter" />
        ) : items.map(item => (
          <Pressable
            key={item.loan.id}
            testID={`bulk-item-${item.loan.id}`}
            onPress={() => setSelected(s => ({ ...s, [item.loan.id]: !s[item.loan.id] }))}
            style={({ pressed }) => ({
              backgroundColor: c.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: 8,
              borderWidth: 1, borderColor: selected[item.loan.id] ? c.brandPrimary : c.border, opacity: pressed ? 0.8 : 1,
              flexDirection: 'row', alignItems: 'center',
            })}
          >
            <View style={{
              width: 22, height: 22, borderRadius: 6, borderWidth: 2,
              borderColor: selected[item.loan.id] ? c.brandPrimary : c.borderStrong,
              backgroundColor: selected[item.loan.id] ? c.brandPrimary : 'transparent',
              alignItems: 'center', justifyContent: 'center', marginRight: 12,
            }}>
              {selected[item.loan.id] && <Ionicons name="checkmark" size={14} color={c.onBrandPrimary} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: '500' }}>{item.customer.name}</Text>
              <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>Due {formatDate(item.loan.dueDate)} • Balance {formatCurrency(item.loan.balanceAmount)}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      {items.length > 0 && (
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: spacing.md, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.divider }}>
          <Button label={`Send to ${selectedCount} customer${selectedCount !== 1 ? 's' : ''}`} icon="logo-whatsapp" onPress={send} disabled={selectedCount === 0} testID="bulk-send-btn" />
        </View>
      )}
    </Screen>
  );
}
