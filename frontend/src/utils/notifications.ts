import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { listLoans, getCustomer, getSetting, setSetting } from '../db';
import { isOverdue, formatCurrency, formatDate } from './format';

// Foreground notification behaviour
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const ensureAndroidChannel = async () => {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('due-reminders', {
      name: 'Loan Due Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#047857',
    });
  }
};

export const requestPermissions = async (): Promise<{ granted: boolean; canAskAgain: boolean }> => {
  await ensureAndroidChannel();
  const { status: existing, canAskAgain } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return { granted: true, canAskAgain: true };
  if (!canAskAgain) return { granted: false, canAskAgain: false };
  const { status } = await Notifications.requestPermissionsAsync();
  const post = await Notifications.getPermissionsAsync();
  return { granted: status === 'granted', canAskAgain: post.canAskAgain };
};

export const cancelAllReminders = async () => {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}
};

/**
 * Schedules reminders for every active loan:
 *  - 3 days before due date (9:00 AM local)
 *  - On due date (9:00 AM local)
 *  - If already overdue: schedule a "still overdue" nudge for tomorrow 9:00 AM
 * Returns number of notifications scheduled.
 */
export const rescheduleDueReminders = async (): Promise<number> => {
  await cancelAllReminders();
  const enabled = (await getSetting('notificationsEnabled')) === '1';
  if (!enabled) return 0;

  const orgName = (await getSetting('organizationName')) || 'Amanah Finance';
  const loans = await listLoans('active');
  const now = Date.now();
  let count = 0;

  for (const loan of loans) {
    const cust = await getCustomer(loan.customerId);
    if (!cust) continue;
    const due = new Date(loan.dueDate);

    // Normalise to 9:00 local on target day
    const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate(), 9, 0, 0);
    const threeDaysBefore = new Date(dueDay.getTime() - 3 * 24 * 3600 * 1000);
    const overdue = isOverdue(loan.dueDate);

    if (!overdue) {
      if (threeDaysBefore.getTime() > now) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `${cust.name} — due in 3 days`,
            body: `${loan.loanNumber} • Balance ${formatCurrency(loan.balanceAmount)} • Due ${formatDate(loan.dueDate)}`,
            data: { loanId: loan.id, type: 'upcoming' },
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: threeDaysBefore } as any,
        });
        count++;
      }
      if (dueDay.getTime() > now) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `${cust.name} — payment due today`,
            body: `${loan.loanNumber} • ${formatCurrency(loan.balanceAmount)} outstanding • ${orgName}`,
            data: { loanId: loan.id, type: 'due' },
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: dueDay } as any,
        });
        count++;
      }
    } else {
      // Nudge tomorrow at 9:00 AM
      const tomorrow = new Date(now + 24 * 3600 * 1000);
      const nudge = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 9, 0, 0);
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `Overdue: ${cust.name}`,
          body: `${loan.loanNumber} • ${formatCurrency(loan.balanceAmount)} pending`,
          data: { loanId: loan.id, type: 'overdue' },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: nudge } as any,
      });
      count++;
    }
  }

  await setSetting('lastRescheduleAt', new Date().toISOString());
  return count;
};

export const getScheduledCount = async (): Promise<number> => {
  try {
    const list = await Notifications.getAllScheduledNotificationsAsync();
    return list.length;
  } catch {
    return 0;
  }
};
