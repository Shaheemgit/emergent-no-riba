import React from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator, ViewStyle, TextStyle, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '../theme';

export const Card = ({ children, style, onPress, testID }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[]; onPress?: () => void; testID?: string }) => {
  const { c, isDark } = useTheme();
  const cardStyle: ViewStyle = {
    backgroundColor: c.surface, borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: c.border,
    ...(isDark ? {} : { shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1 }),
  };
  if (onPress) return <Pressable testID={testID} onPress={onPress} style={({ pressed }) => [cardStyle, style, pressed && { opacity: 0.7 }]}>{children}</Pressable>;
  return <View testID={testID} style={[cardStyle, style]}>{children}</View>;
};

export const Button = ({ label, onPress, variant = 'primary', icon, disabled, testID, style }: {
  label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; icon?: keyof typeof Ionicons.glyphMap; disabled?: boolean; testID?: string; style?: ViewStyle;
}) => {
  const { c } = useTheme();
  const bg = variant === 'primary' ? c.brandPrimary : variant === 'secondary' ? c.brandSecondary : variant === 'danger' ? c.error : 'transparent';
  const fg = variant === 'primary' ? c.onBrandPrimary : variant === 'secondary' ? c.onBrandSecondary : variant === 'danger' ? c.onError : c.brandPrimary;
  return (
    <Pressable testID={testID} onPress={onPress} disabled={disabled} style={({ pressed }) => [{
      backgroundColor: bg, paddingVertical: 14, paddingHorizontal: spacing.md, borderRadius: radius.md,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
      borderWidth: variant === 'ghost' ? 1 : 0, borderColor: c.border,
    }, style]}>
      {icon && <Ionicons name={icon} size={18} color={fg} />}
      <Text style={{ color: fg, fontSize: 15, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );
};

export const Input = ({ value, onChangeText, placeholder, keyboardType, multiline, testID, label, autoCapitalize }: any) => {
  const { c } = useTheme();
  return (
    <View style={{ marginBottom: spacing.md }}>
      {label && <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, marginBottom: 6 }}>{label}</Text>}
      <View style={{
        backgroundColor: c.surfaceSecondary, borderRadius: radius.md, paddingHorizontal: spacing.md,
        paddingVertical: multiline ? 12 : 14, borderWidth: 1, borderColor: c.border,
      }}>
        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.onSurfaceTertiary}
          keyboardType={keyboardType}
          multiline={multiline}
          autoCapitalize={autoCapitalize}
          style={{ color: c.onSurface, fontSize: 15, minHeight: multiline ? 80 : 24, textAlignVertical: multiline ? 'top' : 'center' }}
        />
      </View>
    </View>
  );
};

// Re-import TextInput for the Input component above

export const Badge = ({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'success' | 'warning' | 'error' | 'brand' }) => {
  const { c } = useTheme();
  const map = {
    neutral: { bg: c.surfaceTertiary, fg: c.onSurfaceTertiary },
    success: { bg: c.brandSecondary, fg: c.onBrandSecondary },
    warning: { bg: '#FEF3C7', fg: '#92400E' },
    error: { bg: '#FEE2E2', fg: '#991B1B' },
    brand: { bg: c.brandSecondary, fg: c.onBrandSecondary },
  }[tone];
  return (
    <View style={{ backgroundColor: map.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' }}>
      <Text style={{ color: map.fg, fontSize: 11, fontWeight: '500' }}>{label}</Text>
    </View>
  );
};

export const EmptyState = ({ icon = 'file-tray-outline', title, subtitle, action }: { icon?: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string; action?: React.ReactNode }) => {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 64, paddingHorizontal: spacing.lg }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.surfaceSecondary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md }}>
        <Ionicons name={icon} size={32} color={c.onSurfaceTertiary} />
      </View>
      <Text style={{ color: c.onSurface, fontSize: 17, fontWeight: '500', marginBottom: 4 }}>{title}</Text>
      {subtitle && <Text style={{ color: c.onSurfaceTertiary, fontSize: 13, textAlign: 'center', marginBottom: spacing.md }}>{subtitle}</Text>}
      {action}
    </View>
  );
};

export const Loader = () => {
  const { c } = useTheme();
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}><ActivityIndicator color={c.brandPrimary} /></View>;
};

export const Row = ({ label, value, testID }: { label: string; value: string; testID?: string }) => {
  const { c } = useTheme();
  return (
    <View testID={testID} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.divider }}>
      <Text style={{ color: c.onSurfaceTertiary, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: '500', flexShrink: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );
};

export const Screen = ({ children, title, showBack, right }: { children: React.ReactNode; title: string; showBack?: boolean; right?: React.ReactNode }) => {
  const { c } = useTheme();
  const router = require('expo-router').useRouter();
  const { SafeAreaView } = require('react-native-safe-area-context');
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.surface }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.divider }}>
        {showBack && (
          <Pressable testID="back-btn" onPress={() => router.back()} style={{ marginRight: 8, padding: 4 }}>
            <Ionicons name="chevron-back" size={26} color={c.onSurface} />
          </Pressable>
        )}
        <Text style={{ color: c.onSurface, fontSize: 20, fontWeight: '600', flex: 1 }}>{title}</Text>
        {right}
      </View>
      {children}
    </SafeAreaView>
  );
};
