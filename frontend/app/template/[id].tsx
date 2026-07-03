import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Input, Button, Card } from '@/src/components/ui';
import { Template, getTemplate, upsertTemplate, deleteTemplate } from '@/src/db';
import { interpolate } from '@/src/utils/whatsapp';

const CATEGORIES = ['Loan Approved', 'Loan Disbursed', 'Payment Received', 'Due Reminder', 'Overdue Reminder', 'Agreement Ready', 'Agreement Renewal', 'Thank You', 'General Message', 'Custom'];
const VARIABLES = ['{customer_name}', '{loan_number}', '{loan_amount}', '{balance}', '{payment_amount}', '{payment_date}', '{due_date}', '{organization}', '{phone}'];

export default function TemplateEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Custom');
  const [body, setBody] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const isNew = id === 'new';

  useEffect(() => {
    if (!isNew && id) getTemplate(id).then(t => {
      if (t) { setTitle(t.title); setCategory(t.category); setBody(t.body); setIsDefault(!!t.isDefault); }
    });
  }, [id, isNew]);

  const save = async () => {
    if (!title.trim() || !body.trim()) return;
    await upsertTemplate({ id: isNew ? undefined : id, title, category, body, isDefault: isDefault ? 1 : 0 });
    router.back();
  };

  const remove = async () => {
    if (isNew || !id) return;
    await deleteTemplate(id);
    router.back();
  };

  const insertVar = (v: string) => setBody(prev => prev + v);

  const preview = interpolate(body, {
    customer_name: 'Ahmed', loan_number: 'L00123', loan_amount: '50,000', balance: '25,000',
    payment_amount: '5,000', payment_date: '01 Jan 2026', due_date: '15 Feb 2026',
    organization: 'Amanah Finance', phone: '+919876543210',
  });

  return (
    <Screen title={isNew ? 'New Template' : 'Edit Template'} showBack>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}>
        <Input label="Title *" value={title} onChangeText={setTitle} testID="input-tpl-title" />
        <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, marginBottom: 6 }}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8, marginBottom: spacing.md }}>
          {CATEGORIES.map(cat => (
            <Pressable key={cat} testID={`cat-${cat}`} onPress={() => setCategory(cat)} style={{
              paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill,
              backgroundColor: category === cat ? c.brandPrimary : c.surfaceSecondary,
              borderWidth: 1, borderColor: category === cat ? c.brandPrimary : c.border,
            }}>
              <Text style={{ color: category === cat ? c.onBrandPrimary : c.onSurface, fontSize: 13 }}>{cat}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Input label="Message Body *" value={body} onChangeText={setBody} multiline testID="input-tpl-body" />

        <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, marginBottom: 6 }}>Insert Variable</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md }}>
          {VARIABLES.map(v => (
            <Pressable key={v} testID={`var-${v}`} onPress={() => insertVar(v)} style={{
              paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill,
              backgroundColor: c.brandSecondary,
            }}>
              <Text style={{ color: c.onBrandSecondary, fontSize: 12 }}>{v}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable testID="toggle-default" onPress={() => setIsDefault(!isDefault)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, marginBottom: spacing.md }}>
          <View style={{
            width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: isDefault ? c.brandPrimary : c.borderStrong,
            backgroundColor: isDefault ? c.brandPrimary : 'transparent', alignItems: 'center', justifyContent: 'center'
          }}>
            {isDefault && <Text style={{ color: c.onBrandPrimary, fontSize: 14, fontWeight: '600' }}>✓</Text>}
          </View>
          <Text style={{ color: c.onSurface, fontSize: 14 }}>Set as default for this category</Text>
        </Pressable>

        <Card style={{ marginBottom: spacing.md, backgroundColor: c.surfaceSecondary }}>
          <Text style={{ color: c.onSurfaceTertiary, fontSize: 11, textTransform: 'uppercase', marginBottom: 6 }}>Preview</Text>
          <Text style={{ color: c.onSurface, fontSize: 13, lineHeight: 20 }}>{preview}</Text>
        </Card>

        <Button label="Save Template" onPress={save} testID="save-template-btn" />
        {!isNew && <Button label="Delete Template" variant="danger" onPress={remove} style={{ marginTop: spacing.sm }} testID="delete-template-btn" />}
      </ScrollView>
    </Screen>
  );
}
