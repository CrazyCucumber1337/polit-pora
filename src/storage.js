import AsyncStorage from '@react-native-async-storage/async-storage';
import { migratePlants } from './plants';

const KEY = 'plants:v2';

export async function loadPlants() {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    const old = await AsyncStorage.getItem('plants:v1');
    if (old) {
      const data = JSON.parse(old);
      const migrated = migratePlants(data);
      await AsyncStorage.setItem(KEY, JSON.stringify(migrated));
      return migrated;
    }
    return [];
  }
  const data = JSON.parse(raw);
  return migratePlants(data);
}

export async function savePlants(plants) {
  await AsyncStorage.setItem(KEY, JSON.stringify(plants));
}