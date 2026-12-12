import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { daysLeft, today } from './plants';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const REQUESTED_KEY = 'notifications:permission-requested';
let initialPermission;
let reminderUpdates = Promise.resolve();

async function requestInitialPermission() {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (granted || !canAskAgain || (await AsyncStorage.getItem(REQUESTED_KEY))) {
    return false;
  }
  await AsyncStorage.setItem(REQUESTED_KEY, '1');
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export function requestNotificationPermissionOnce() {
  if (Platform.OS === 'web') return Promise.resolve(false);
  initialPermission ??= requestInitialPermission();
  return initialPermission;
}

function queueReminderUpdate(update) {
  const result = reminderUpdates.then(update);
  reminderUpdates = result.catch(() => {});
  return result;
}

export async function rescheduleAll(plants) {
  if (Platform.OS === 'web') return;
  return queueReminderUpdate(() => updateReminders(plants));
}

async function updateReminders(plants) {
  const { granted } = await Notifications.getPermissionsAsync();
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
  await queueReminderUpdate(() =>
    Notifications.cancelScheduledNotificationAsync(`plant-${id}`)
  ).catch(() => {});
}
