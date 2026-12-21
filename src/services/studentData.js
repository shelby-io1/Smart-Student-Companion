import AsyncStorage from '@react-native-async-storage/async-storage';

const storageKey = (userId, kind) => `@student_companion_${userId}_${kind}`;

export const readStudentData = async (userId, kind, fallback = []) => {
  if (!userId) return fallback;
  try {
    const value = await AsyncStorage.getItem(storageKey(userId, kind));
    return value ? JSON.parse(value) : fallback;
  } catch (_) {
    return fallback;
  }
};

export const writeStudentData = async (userId, kind, value) => {
  if (!userId) return;
  await AsyncStorage.setItem(storageKey(userId, kind), JSON.stringify(value));
};

export const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const dateKey = (date = new Date()) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
