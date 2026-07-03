import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Card, EmptyState, Button } from '@/src/components/ui';
import { Template, listTemplates, deleteTemplate } from '@/src/db';

export default function TemplatesScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);

  const load = useCallback(async () => setTemplates(await listTemplates()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const grouped = templates.reduce<Record<string, Template[]>>((acc, t) => {
    (acc[t.category] = acc[t.category] || []).push(t);
    return acc;
  }, {});

  return (
    <Screen title="WhatsApp Templates" showBack right={
      <Pressable testID="new-template-btn" onPress={() => router.push('/template/new')}><Ionicons name="add" size={24} color={c.brandPrimary} /></Pressable>
    }>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
        {templates.length === 0 ? (
          <EmptyState icon="chatbubbles-outline" title="No templates" subtitle="Create your first WhatsApp template" />
        ) : Object.keys(grouped).map(cat => (
          <View key={cat} style={{ marginBottom: spacing.md }}>
            <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, paddingHorizontal: 4 }}>{cat}</Text>
            {grouped[cat].map(t => (
              <Card key={t.id} onPress={() => router.push(`/template/${t.id}`)} style={{ marginBottom: spacing.sm }} testID={`template-${t.id}`}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '500', flex: 1 }}>{t.title}</Text>
                  {t.isDefault ? <View style={{ backgroundColor: c.brandSecondary, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill }}><Text style={{ color: c.onBrandSecondary, fontSize: 10, fontWeight: '500' }}>DEFAULT</Text></View> : null}
                </View>
                <Text numberOfLines={3} style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 6, lineHeight: 18 }}>{t.body}</Text>
              </Card>
            ))}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}
