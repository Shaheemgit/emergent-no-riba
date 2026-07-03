import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Image, Modal } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, spacing, radius } from '@/src/theme';
import { Screen, Input, Button } from '@/src/components/ui';
import { getCustomer, upsertCustomer } from '@/src/db';
import { pickCustomerPhoto } from '@/src/utils/photo';

export default function NewCustomer() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { c } = useTheme();
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [address, setAddress] = useState('');
  const [occupation, setOccupation] = useState('');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<string | undefined>();
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (id) getCustomer(id).then(x => {
      if (x) {
        setName(x.name); setPhone(x.phone || ''); setWhatsappNumber(x.whatsappNumber || '');
        setAddress(x.address || ''); setOccupation(x.occupation || ''); setNotes(x.notes || '');
        setPhoto(x.photo);
      }
    });
  }, [id]);

  const choosePhoto = async (source: 'library' | 'camera') => {
    setPickerOpen(false);
    const uri = await pickCustomerPhoto(source);
    if (uri) setPhoto(uri);
  };

  const save = async () => {
    if (!name.trim()) return;
    await upsertCustomer({ id, name: name.trim(), phone: phone.trim(), whatsappNumber: whatsappNumber.trim() || phone.trim(), address, occupation, notes, photo });
    router.back();
  };

  return (
    <Screen title={id ? 'Edit Customer' : 'New Customer'} showBack>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }}>
        {/* Photo picker */}
        <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
          <Pressable testID="pick-photo-btn" onPress={() => setPickerOpen(true)} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
            <View style={{
              width: 108, height: 108, borderRadius: 54, backgroundColor: c.surfaceSecondary,
              borderWidth: 2, borderColor: c.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
            }}>
              {photo ? (
                <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} />
              ) : (
                <Ionicons name="person" size={44} color={c.onSurfaceTertiary} />
              )}
            </View>
            <View style={{
              position: 'absolute', right: 0, bottom: 0,
              width: 32, height: 32, borderRadius: 16, backgroundColor: c.brandPrimary,
              alignItems: 'center', justifyContent: 'center',
              borderWidth: 2, borderColor: c.surface,
            }}>
              <Ionicons name="camera" size={16} color={c.onBrandPrimary} />
            </View>
          </Pressable>
          <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 8 }}>{photo ? 'Tap to change photo' : 'Add photo'}</Text>
        </View>

        <Input label="Full Name *" value={name} onChangeText={setName} placeholder="e.g. Abdul Rahman" testID="input-name" />
        <Input label="Phone" value={phone} onChangeText={setPhone} placeholder="+91..." keyboardType="phone-pad" testID="input-phone" />
        <Input label="WhatsApp (if different)" value={whatsappNumber} onChangeText={setWhatsappNumber} placeholder="+91..." keyboardType="phone-pad" testID="input-whatsapp" />
        <Input label="Occupation" value={occupation} onChangeText={setOccupation} placeholder="e.g. Shopkeeper" testID="input-occupation" />
        <Input label="Address" value={address} onChangeText={setAddress} placeholder="Full address" multiline testID="input-address" />
        <Input label="Notes" value={notes} onChangeText={setNotes} placeholder="Additional notes" multiline testID="input-notes" />
        <Button label={id ? 'Update Customer' : 'Save Customer'} onPress={save} testID="save-customer-btn" />
      </ScrollView>

      <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={() => setPickerOpen(false)}>
          <Pressable onPress={() => {}} style={{ marginTop: 'auto', backgroundColor: c.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.md, paddingBottom: spacing.xl }}>
            <View style={{ width: 40, height: 4, backgroundColor: c.borderStrong, borderRadius: 2, alignSelf: 'center', marginBottom: spacing.md }} />
            <Text style={{ color: c.onSurface, fontSize: 17, fontWeight: '600', marginBottom: spacing.md, textAlign: 'center' }}>Add Photo</Text>
            <Pressable testID="pick-from-library" onPress={() => choosePhoto('library')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, opacity: pressed ? 0.6 : 1 })}>
              <Ionicons name="image" size={22} color={c.brandPrimary} />
              <Text style={{ marginLeft: 12, color: c.onSurface, fontSize: 15 }}>Choose from Library</Text>
            </Pressable>
            <Pressable testID="pick-from-camera" onPress={() => choosePhoto('camera')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, opacity: pressed ? 0.6 : 1 })}>
              <Ionicons name="camera" size={22} color={c.brandPrimary} />
              <Text style={{ marginLeft: 12, color: c.onSurface, fontSize: 15 }}>Take Photo</Text>
            </Pressable>
            {photo && (
              <Pressable testID="remove-photo" onPress={() => { setPhoto(undefined); setPickerOpen(false); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, opacity: pressed ? 0.6 : 1 })}>
                <Ionicons name="trash" size={22} color={c.error} />
                <Text style={{ marginLeft: 12, color: c.error, fontSize: 15 }}>Remove Photo</Text>
              </Pressable>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
