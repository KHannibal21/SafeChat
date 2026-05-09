import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { clearHistory, deleteHistoryItem, getHistory, HistoryItem } from '@/services/storage';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Константы (только русский язык)
const TEXTS = {
  title: 'История проверок',
  empty: 'История пуста',
  clearAll: 'Очистить всё',
  delete: 'Удалить',
  confirmClearTitle: 'Очистить историю',
  confirmClearMessage: 'Вы уверены, что хотите удалить все записи?',
  confirmDeleteTitle: 'Удалить запись',
  confirmDeleteMessage: 'Удалить эту запись из истории?',
  cancel: 'Отмена',
  yes: 'Да',
  searchPlaceholder: 'Поиск по тексту...',
};

// Форматирование даты (на русском)
const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const timeStr = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

  if (date >= today) {
    return `Сегодня, ${timeStr}`;
  } else if (date >= yesterday) {
    return `Вчера, ${timeStr}`;
  } else {
    const options: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    };
    return date.toLocaleDateString('ru-RU', options) + `, ${timeStr}`;
  }
};

// Компонент одного элемента списка (теперь можно использовать хуки)
const HistoryItemComponent = React.memo(({ 
  item, 
  index, 
  onPress, 
  onDelete,
  colors,
  isDeleting 
}: { 
  item: HistoryItem; 
  index: number; 
  onPress: (item: HistoryItem) => void; 
  onDelete: (id: string) => void; 
  colors: any; 
  isDeleting: boolean;
}) => {
  const scale = new Animated.Value(0);
  React.useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      delay: index * 50,
      useNativeDriver: true,
    }).start();
  }, []);

  const getResultColor = (result: string) => {
    switch (result) {
      case 'safe': return colors.success;
      case 'warning': return colors.warning;
      case 'danger': return colors.error;
      default: return colors.icon;
    }
  };

  const getResultLabel = (result: string) => {
    switch (result) {
      case 'safe': return 'Безопасно';
      case 'warning': return 'Риск';
      case 'danger': return 'Опасно';
      default: return '';
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[styles.item, { backgroundColor: colors.cardBackground }]}
        onPress={() => onPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.itemContent}>
          <Text style={[styles.itemText, { color: colors.text }]} numberOfLines={2}>
            {item.text}
          </Text>
          <Text style={[styles.itemDate, { color: colors.icon }]}>
            {formatDate(item.date)}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: getResultColor(item.result) }]}>
          <Text style={styles.badgeText}>{getResultLabel(item.result)}</Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => onDelete(item.id)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          disabled={isDeleting}
        >
          <Ionicons name="trash-outline" size={20} color={colors.icon} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
});

export default function HistoryScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const loadHistory = async () => {
    setLoading(true);
    const items = await getHistory();
    setHistory(items);
    setFilteredHistory(items);
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHistory();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  // Фильтрация при изменении поискового запроса
  useMemo(() => {
    if (searchQuery.trim() === '') {
      setFilteredHistory(history);
    } else {
      const query = searchQuery.toLowerCase().trim();
      const filtered = history.filter(item =>
        item.text.toLowerCase().includes(query)
      );
      setFilteredHistory(filtered);
    }
  }, [searchQuery, history]);

  const handleDeleteItem = (id: string) => {
    Alert.alert(
      TEXTS.confirmDeleteTitle,
      TEXTS.confirmDeleteMessage,
      [
        { text: TEXTS.cancel, style: 'cancel' },
        {
          text: TEXTS.yes,
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            await deleteHistoryItem(id);
            setHistory(prev => prev.filter(item => item.id !== id));
            setIsDeleting(false);
          },
        },
      ]
    );
  };

  const handleClearAll = () => {
    if (history.length === 0) return;
    Alert.alert(
      TEXTS.confirmClearTitle,
      TEXTS.confirmClearMessage,
      [
        { text: TEXTS.cancel, style: 'cancel' },
        {
          text: TEXTS.yes,
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            await clearHistory();
            setHistory([]);
            setIsDeleting(false);
          },
        },
      ]
    );
  };

  const handleItemPress = (item: HistoryItem) => {
    const result = {
      isToxic: item.result !== 'safe',
      toxicityLevel: item.result,
      explanation: item.explanation,
      toxicPhrases: [],
    };
    router.push({
      pathname: '/result',
      params: {
        originalText: item.text,
        resultJson: JSON.stringify(result),
      },
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      {/* Заголовок */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{TEXTS.title}</Text>
        {history.length > 0 && (
          <TouchableOpacity onPress={handleClearAll} style={styles.clearButton} disabled={isDeleting}>
            <Ionicons name="trash-bin" size={18} color={colors.error} />
            <Text style={[styles.clearText, { color: colors.error }]}>{TEXTS.clearAll}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Поиск */}
      {history.length > 0 && (
        <View style={[styles.searchContainer, { backgroundColor: colors.cardBackground }]}>
          <Ionicons name="search" size={18} color={colors.icon} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={TEXTS.searchPlaceholder}
            placeholderTextColor={colors.icon}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.icon} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Список истории */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      ) : filteredHistory.length > 0 ? (
        <FlatList
          data={filteredHistory}
          renderItem={({ item, index }) => (
            <HistoryItemComponent
              item={item}
              index={index}
              onPress={handleItemPress}
              onDelete={handleDeleteItem}
              colors={colors}
              isDeleting={isDeleting}
            />
          )}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.tint}
              colors={[colors.tint]}
            />
          }
        />
      ) : (
        <View style={styles.center}>
          <Ionicons name="document-text-outline" size={60} color={colors.icon} />
          <Text style={[styles.emptyText, { color: colors.icon }]}>
            {searchQuery ? 'Ничего не найдено' : TEXTS.empty}
          </Text>
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={[styles.clearSearchText, { color: colors.tint }]}>Сбросить поиск</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

// Стили остаются без изменений (такие же, как в предыдущей версии)
const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: { fontSize: 28, fontWeight: '700' },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
  },
  clearText: { fontSize: 14, fontWeight: '500' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 16, paddingVertical: 4 },
  listContent: { paddingHorizontal: 20, paddingBottom: 20, gap: 12 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  itemContent: { flex: 1, marginRight: 12 },
  itemText: { fontSize: 16, fontWeight: '500', marginBottom: 4 },
  itemDate: { fontSize: 12 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginRight: 10 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  deleteButton: { padding: 4 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  emptyText: { fontSize: 16, textAlign: 'center' },
  clearSearchText: { fontSize: 14, fontWeight: '500', marginTop: 8 },
});