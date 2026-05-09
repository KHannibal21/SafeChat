import AsyncStorage from '@react-native-async-storage/async-storage';

export interface HistoryItem {
  id: string;
  text: string;
  result: 'safe' | 'warning' | 'danger';
  explanation: string;
  date: string; // ISO string
}

const STORAGE_KEY = 'safechat_history';

export async function saveHistoryItem(item: HistoryItem): Promise<void> {
  try {
    const existing = await getHistory();
    const updated = [item, ...existing].slice(0, 50);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save history', e);
  }
}

export async function getHistory(): Promise<HistoryItem[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to load history', e);
    return [];
  }
}

export async function clearHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear history', e);
  }
}

// Новая функция для удаления одного элемента
export async function deleteHistoryItem(id: string): Promise<void> {
  try {
    const existing = await getHistory();
    const updated = existing.filter(item => item.id !== id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to delete history item', e);
  }
}