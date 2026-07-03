import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';

const ITEMS: { icon: any; label: string; subtitle: string; route: string; testID: string }[] = [
  { icon: 'chatbubbles-outline', label: 'WhatsApp Templates', subtitle: 'Manage message templates', route: '/templates', testID: 'menu-templates' },
  { icon: 'send-outline', label: 'Bulk WhatsApp', subtitle: 'Send reminders to multiple customers', route: '/bulk-whatsapp', testID: 'menu-bulk-whatsapp' },
  { icon: 'stats-chart-outline', label: 'Reports', subtitle: 'Statements, collections, outstanding', route: '/reports', testID: 'menu-reports' },
  { icon: 'search-outline', label: 'Global Search', subtitle: 'Search everything', route: '/search', testID: 'menu-search' },
  { icon: 'settings-outline', label: 'Settings', subtitle: 'Organization & preferences', route: '/settings', testID: 'menu-settings' },
];

export default function MoreScreen() {
  const { c } = useTheme();
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.surface }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: 8, paddingBottom: spacing.md }}>
        <Text style={{ color: c.onSurface, fontSize: 24, fontWeight: '600' }}>More</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: 100 }}>
        <View style={{ backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, overflow: 'hidden' }}>
          {ITEMS.map((item, idx) => (
            <Pressable
              testID={item.testID}
              key={item.route}
              onPress={() => router.push(item.route as any)}
              style={({ pressed }) => ({
                paddingHorizontal: spacing.md, paddingVertical: 14, flexDirection: 'row', alignItems: 'center',
                borderBottomWidth: idx < ITEMS.length - 1 ? StyleSheet.hairlineWidth : 0, borderBottomColor: c.divider,
                backgroundColor: pressed ? c.surfaceSecondary : 'transparent',
              })}
            >
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.brandSecondary, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md }}>
                <Ionicons name={item.icon} size={18} color={c.onBrandSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '500' }}>{item.label}</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>{item.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.onSurfaceTertiary} />
            </Pressable>
          ))}
        </View>
        <Text style={{ color: c.onSurfaceTertiary, fontSize: 11, textAlign: 'center', marginTop: spacing.lg }}>Amanah Finance • v1.0 • Offline-First</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
