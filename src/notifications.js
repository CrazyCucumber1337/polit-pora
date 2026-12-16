import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { daysLeft, today } from './plants';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensurePermissions() {
  if (Platform.OS === 'web') return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function rescheduleAll(plants) {
  if (Platform.OS === 'web') return;

  const granted = await ensurePermissions();
  if (!granted) return;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if (n.identifier?.startsWith('plant-')) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }

  const now = today();
  for (const plant of plants) {
    const left = daysLeft(plant, now);
    let targetDate = new Date();
    targetDate.setHours(9, 0, 0, 0);

    if (left > 0) {
      targetDate.setDate(targetDate.getDate() + left);
    } else {
      targetDate.setDate(targetDate.getDate() + 1);
    }

    if (targetDate.getTime() <= Date.now()) {
      targetDate.setDate(targetDate.getDate() + 1);
    }

    try {
      await Notifications.scheduleNotificationAsync({
        identifier: `plant-${plant.id}`,
        content: {
          title: 'Полить пора',
          body: `Пора полить «${plant.name}»`,
          data: { plantId: plant.id },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: targetDate,
        },
      });
    } catch (e) {
      console.warn('Не удалось запланировать уведомление', plant.name, e);
    }
  }
}

export async function cancelForPlant(id) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(`plant-${id}`);
  } catch {
    // ignore
  }
}