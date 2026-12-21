import { Platform } from 'react-native';
import { dateKey } from './studentData';

let handlerRegistered = false;
const loadNotifications = async () => {
  if (Platform.OS === 'web') return null;
  const notifications = await import('expo-notifications');
  if (!handlerRegistered) {
    notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    handlerRegistered = true;
  }
  return notifications;
};

export const scheduleAssignmentReminder = async (assignment) => {
  const notifications = await loadNotifications();
  if (!notifications) return null;
  if (Platform.OS === 'android') {
    await notifications.setNotificationChannelAsync('assignment-deadlines', {
      name: 'Assignment deadlines',
      importance: notifications.AndroidImportance.DEFAULT,
    });
  }
  const permission = await notifications.getPermissionsAsync();
  const result = permission.status === 'granted' ? permission : await notifications.requestPermissionsAsync();
  if (result.status !== 'granted') return null;

  const triggerDate = new Date(`${assignment.deadline}T09:00:00`);
  if (triggerDate <= new Date()) {
    if (assignment.deadline !== dateKey()) return null;
    triggerDate.setTime(Date.now() + 60 * 1000);
  }
  return notifications.scheduleNotificationAsync({
    content: {
      title: 'Assignment due today',
      body: `${assignment.title}${assignment.subject ? ` · ${assignment.subject}` : ''} is due today.`,
      data: { assignmentId: assignment.id },
      ...(Platform.OS === 'android' ? { channelId: 'assignment-deadlines' } : {}),
    },
    trigger: { type: notifications.SchedulableTriggerInputTypes.DATE, date: triggerDate },
  });
};

export const cancelAssignmentReminder = async (notificationId) => {
  if (!notificationId) return;
  const notifications = await loadNotifications();
  if (notifications) await notifications.cancelScheduledNotificationAsync(notificationId);
};
