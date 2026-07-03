// Web fallback — expo-notifications isn't available on the web preview.
// Provide no-op stubs so the shared code paths don't crash.

export const ensureAndroidChannel = async () => {};
export const requestPermissions = async () => ({ granted: false, canAskAgain: false });
export const cancelAllReminders = async () => {};
export const rescheduleDueReminders = async () => 0;
export const getScheduledCount = async () => 0;
