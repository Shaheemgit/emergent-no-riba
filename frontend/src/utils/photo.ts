import * as ImagePicker from 'expo-image-picker';
import { Platform, Linking } from 'react-native';

/**
 * Pick an image from library or camera and return a base64 data URI.
 * source: 'library' (default) or 'camera'
 */
export const pickCustomerPhoto = async (
  source: 'library' | 'camera' = 'library'
): Promise<string | null> => {
  // Permissions
  if (source === 'camera') {
    const { status, canAskAgain } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      if (!canAskAgain && Platform.OS !== 'web') Linking.openSettings();
      return null;
    }
  } else {
    const { status, canAskAgain } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      if (!canAskAgain && Platform.OS !== 'web') Linking.openSettings();
      return null;
    }
  }

  const opts: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.6,
    base64: true,
  };

  const result = source === 'camera'
    ? await ImagePicker.launchCameraAsync(opts)
    : await ImagePicker.launchImageLibraryAsync(opts);

  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  if (asset.base64) return `data:image/jpeg;base64,${asset.base64}`;
  return asset.uri || null;
};
