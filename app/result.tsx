import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Clipboard,
  Easing,
  Linking,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface AnalysisResult {
  isToxic: boolean;
  toxicityLevel: 'safe' | 'warning' | 'danger';
  explanation: string;
  toxicPhrases?: string[];
}

// Контакты для экстренной помощи (Казахстан)
const EMERGENCY_CONTACTS = [
  { phone: '150', label: 'Детская линия' },
  { phone: '102', label: 'Полиция' },
];

export default function ResultScreen() {
  const params = useLocalSearchParams<{ originalText: string; resultJson: string }>();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  // Анимации
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const originalText = params.originalText || '';
  const result: AnalysisResult = params.resultJson
    ? JSON.parse(params.resultJson)
    : {
        isToxic: false,
        toxicityLevel: 'safe',
        explanation: '',
        toxicPhrases: [],
      };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'safe': return colors.success;
      case 'warning': return colors.warning;
      case 'danger': return colors.error;
      default: return colors.icon;
    }
  };

  const getLevelIcon = (level: string): keyof typeof Ionicons.glyphMap => {
    switch (level) {
      case 'safe': return 'checkmark-circle';
      case 'warning': return 'warning';
      case 'danger': return 'alert-circle';
      default: return 'help-circle';
    }
  };

  const getLevelText = (level: string) => {
    switch (level) {
      case 'safe': return 'Безопасно';
      case 'warning': return 'Есть риск';
      case 'danger': return 'Опасно';
      default: return '';
    }
  };

  const getRecommendations = (level: string) => {
    switch (level) {
      case 'danger':
        return 'Это сообщение содержит явные признаки буллинга. Рекомендуем обратиться за помощью.';
      case 'warning':
        return 'Сообщение может содержать скрытую агрессию. Будьте внимательны.';
      default:
        return 'Сообщение безопасно. Но всегда важно сохранять бдительность.';
    }
  };

  const handleCopy = (text: string) => {
    Clipboard.setString(text);
    // Можно показать всплывающее уведомление, но для простоты используем alert
    alert('Скопировано в буфер обмена');
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Результат проверки в SafeChat:\n\n"${originalText}"\n\nАнализ: ${result.explanation}`,
      });
    } catch (error) {
      console.log('Ошибка при попытке поделиться', error);
    }
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone}`).catch(() => {
      alert('Не удалось совершить звонок');
    });
  };

  const handleRepeat = () => {
    router.replace('/(tabs)'); // переход на главный экран (сбрасываем стек)
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'left', 'right', 'bottom']}>
      {/* Заголовок */}
      <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={colors.tint} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Результат анализа</Text>
        <View style={{ width: 40 }} />
      </Animated.View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Бейдж с уровнем опасности и иконкой */}
        <Animated.View
          style={[
            styles.levelBadge,
            { backgroundColor: getLevelColor(result.toxicityLevel), transform: [{ scale: scaleAnim }] },
          ]}
        >
          <Ionicons name={getLevelIcon(result.toxicityLevel)} size={24} color="#fff" />
          <Text style={styles.levelText}>{getLevelText(result.toxicityLevel)}</Text>
        </Animated.View>

        {/* Рекомендация */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <Text style={[styles.recommendation, { color: colors.icon }]}>
            {getRecommendations(result.toxicityLevel)}
          </Text>
        </Animated.View>

        {/* Карточка с проверенным текстом */}
        <Animated.View style={[styles.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardLabel, { color: colors.icon }]}>Проверенный текст</Text>
            <TouchableOpacity onPress={() => handleCopy(originalText)} style={styles.copyButton}>
              <Ionicons name="copy-outline" size={18} color={colors.tint} />
              <Text style={[styles.copyText, { color: colors.tint }]}>Копировать</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.originalText, { color: colors.text }]}>{originalText}</Text>
        </Animated.View>

        {/* Карточка с анализом */}
        <Animated.View style={[styles.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardLabel, { color: colors.icon }]}>Анализ</Text>
            <TouchableOpacity onPress={() => handleCopy(result.explanation)} style={styles.copyButton}>
              <Ionicons name="copy-outline" size={18} color={colors.tint} />
              <Text style={[styles.copyText, { color: colors.tint }]}>Копировать</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.explanation, { color: colors.text }]}>{result.explanation}</Text>
        </Animated.View>

        {/* Проблемные фразы (если есть) */}
        {result.toxicPhrases && result.toxicPhrases.length > 0 && (
          <Animated.View style={[styles.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <Text style={[styles.cardLabel, { color: colors.icon }]}>Проблемные фразы</Text>
            {result.toxicPhrases.map((phrase, index) => (
              <View key={index} style={styles.phraseRow}>
                <Ionicons name="alert-circle" size={16} color={colors.error} />
                <Text style={[styles.phraseText, { color: colors.text }]}>{phrase}</Text>
                <TouchableOpacity onPress={() => handleCopy(phrase)} style={styles.smallCopy}>
                  <Ionicons name="copy-outline" size={14} color={colors.icon} />
                </TouchableOpacity>
              </View>
            ))}
          </Animated.View>
        )}

        {/* Экстренная помощь (только для опасных случаев) */}
        {result.toxicityLevel === 'danger' && (
          <Animated.View style={[styles.emergencySection, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <Text style={[styles.emergencyTitle, { color: colors.text }]}>Нужна помощь?</Text>
            <View style={styles.emergencyButtons}>
              {EMERGENCY_CONTACTS.map((contact, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.emergencyButton, { backgroundColor: colors.cardBackground }]}
                  onPress={() => handleCall(contact.phone)}
                >
                  <Ionicons name="call" size={20} color={colors.tint} />
                  <Text style={[styles.emergencyButtonText, { color: colors.text }]}>{contact.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>
        )}

        {/* Кнопки действий */}
        <Animated.View style={[styles.actions, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.tint }]}
            onPress={handleRepeat}
            activeOpacity={0.8}
          >
            <Ionicons name="repeat" size={20} color="#fff" />
            <Text style={styles.buttonText}>Проверить снова</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.tint }]}
            onPress={handleShare}
            activeOpacity={0.8}
          >
            <Ionicons name="share-outline" size={20} color={colors.tint} />
            <Text style={[styles.buttonText, { color: colors.tint }]}>Поделиться</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    paddingTop: 20,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 30,
    marginBottom: 12,
    gap: 8,
  },
  levelText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  recommendation: {
    fontSize: 14,
    marginBottom: 20,
    fontStyle: 'italic',
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  copyText: {
    fontSize: 12,
    fontWeight: '500',
  },
  originalText: {
    fontSize: 16,
    lineHeight: 22,
  },
  explanation: {
    fontSize: 16,
    lineHeight: 22,
  },
  phraseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  phraseText: {
    fontSize: 15,
    flex: 1,
  },
  smallCopy: {
    padding: 4,
  },
  emergencySection: {
    marginBottom: 20,
  },
  emergencyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  emergencyButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  emergencyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  emergencyButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 10,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});