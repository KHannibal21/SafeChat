import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { analyzeText } from '@/services/gemini-api';
import { HistoryItem, saveHistoryItem } from '@/services/storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Clipboard,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Константы (только русский язык)
const TEXTS = {
  title: 'SafeChat',
  subtitle: 'Проверь любое сообщение на безопасность',
  placeholder: 'Вставьте или напишите текст...',
  checkButton: 'Проверить',
  suggestionsTitle: 'Попробуйте примеры:',
  infoText: 'Анализ происходит с помощью нейросети. Результат не является абсолютной истиной, но поможет обратить внимание на потенциально опасные сообщения.',
  errorEmpty: 'Введите текст для проверки',
  errorAnalysis: 'Не удалось проанализировать текст. Попробуйте позже.',
  paste: 'Вставить',
  chars: (count: number) => `${count} симв.`,
};

// Примеры сообщений для быстрой проверки
const SUGGESTIONS = [
  'Ты сегодня отлично выглядишь!',
  'Отстань, никто с тобой не хочет общаться',
  'Как дела? Что делаешь?',
  'Ты тупой? Идиот, пошёл вон',
  'Классный пост, молодец!',
];

// Константы для расчёта высоты поля
const BASE_HEIGHT = 50;
const LINE_HEIGHT = 22; // примерная высота строки
const CHARS_PER_LINE = 35; // примерное количество символов в строке

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const router = useRouter();

  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [inputHeight, setInputHeight] = useState<number>(BASE_HEIGHT);
  const inputRef = useRef<TextInput>(null);

  // Анимация появления
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Анимация для кнопки
  const scaleAnim = useRef(new Animated.Value(1)).current;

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
    ]).start();

    return () => {
      setText('');
    };
  }, []);

  // Расчёт высоты при изменении текста (для программной вставки)
  useEffect(() => {
    if (text) {
      // Учитываем количество переносов строк и длину текста
      const linesByBreaks = (text.match(/\n/g) || []).length + 1;
      const estimatedLines = Math.max(linesByBreaks, Math.ceil(text.length / CHARS_PER_LINE));
      const newHeight = BASE_HEIGHT + (estimatedLines - 1) * LINE_HEIGHT;
      setInputHeight(Math.max(BASE_HEIGHT, newHeight));
    } else {
      setInputHeight(BASE_HEIGHT);
    }
  }, [text]);

  const handleCheck = async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      Alert.alert('Ошибка', TEXTS.errorEmpty);
      return;
    }

    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.ease),
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.ease),
      }),
    ]).start();

    setLoading(true);
    Keyboard.dismiss();
    try {
      const result = await analyzeText(trimmed);

      const historyItem: HistoryItem = {
        id: Date.now().toString(),
        text: trimmed,
        result: result.toxicityLevel,
        explanation: result.explanation,
        date: new Date().toISOString(),
      };
      await saveHistoryItem(historyItem);

      router.push({
        pathname: '/result',
        params: {
          originalText: trimmed,
          resultJson: JSON.stringify(result),
        },
      });
    } catch (error) {
      Alert.alert('Ошибка', TEXTS.errorAnalysis);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionPress = (suggestion: string) => {
    setText(suggestion);
    inputRef.current?.focus();
  };

  const clearText = () => {
    setText('');
    inputRef.current?.focus();
  };

  const handlePaste = async () => {
    try {
      const content = await Clipboard.getString();
      if (content) {
        setText(prev => prev + content);
      }
    } catch (e) {
      Alert.alert('Ошибка', 'Не удалось вставить текст');
    }
  };

  const handleContentSizeChange = (e: any) => {
    // Точная высота при ручном вводе
    setInputHeight(e.nativeEvent.contentSize.height);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {/* Заголовок с анимацией */}
            <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <Text style={[styles.title, { color: colors.text }]}>{TEXTS.title}</Text>
              <Text style={[styles.subtitle, { color: colors.icon }]}>{TEXTS.subtitle}</Text>
            </Animated.View>

            {/* Карточка ввода с анимацией */}
            <Animated.View
              style={[
                styles.inputCard,
                { backgroundColor: colors.cardBackground, opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
              ]}
            >
              <View style={styles.inputWrapper}>
                <Ionicons
                  name="chatbubble-outline"
                  size={20}
                  color={colors.icon}
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={inputRef}
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      height: Math.max(BASE_HEIGHT, inputHeight),
                    },
                  ]}
                  placeholder={TEXTS.placeholder}
                  placeholderTextColor={colors.icon}
                  value={text}
                  onChangeText={setText}
                  onContentSizeChange={handleContentSizeChange}
                  multiline
                  textAlignVertical="top"
                  returnKeyType="default"
                  blurOnSubmit={false}
                />
                {text.length > 0 && (
                  <TouchableOpacity onPress={clearText} style={styles.clearButton}>
                    <Ionicons name="close-circle" size={20} color={colors.icon} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Нижняя панель: счётчик символов и кнопка вставки */}
              <View style={styles.inputFooter}>
                <Text style={[styles.charCounter, { color: colors.icon }]}>
                  {TEXTS.chars(text.length)}
                </Text>
                <TouchableOpacity onPress={handlePaste} style={styles.pasteButton}>
                  <Ionicons name="clipboard-outline" size={18} color={colors.tint} />
                  <Text style={[styles.pasteText, { color: colors.tint }]}>{TEXTS.paste}</Text>
                </TouchableOpacity>
              </View>

              {/* Кнопка проверки с анимацией */}
              <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <TouchableOpacity
                  style={[
                    styles.checkButton,
                    { backgroundColor: colors.tint },
                    loading && styles.checkButtonDisabled,
                  ]}
                  onPress={handleCheck}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="shield-checkmark" size={20} color="#fff" />
                      <Text style={styles.checkButtonText}>{TEXTS.checkButton}</Text>
                    </>
                  )}
                </TouchableOpacity>
              </Animated.View>
            </Animated.View>

            {/* Блок примеров с анимацией */}
            <Animated.View style={[styles.suggestionsContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <Text style={[styles.suggestionsTitle, { color: colors.text }]}>
                {TEXTS.suggestionsTitle}
              </Text>
              <View style={styles.chipContainer}>
                {SUGGESTIONS.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[styles.chip, { backgroundColor: colors.cardBackground }]}
                    onPress={() => handleSuggestionPress(item)}
                  >
                    <Text style={[styles.chipText, { color: colors.text }]} numberOfLines={1}>
                      {item.length > 25 ? item.slice(0, 25) + '…' : item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Animated.View>

            {/* Дополнительная информация с анимацией */}
            <Animated.View
              style={[
                styles.infoBox,
                { backgroundColor: colors.cardBackground, opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
              ]}
            >
              <Ionicons name="information-circle-outline" size={20} color={colors.tint} />
              <Text style={[styles.infoText, { color: colors.icon }]}>{TEXTS.infoText}</Text>
            </Animated.View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  header: {
    marginTop: 20,
    marginBottom: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
  },
  inputCard: {
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 24,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    position: 'relative',
  },
  inputIcon: {
    marginRight: 10,
    marginTop: 12,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    paddingRight: 40,
  },
  clearButton: {
    position: 'absolute',
    right: 8,
    top: 12,
    padding: 4,
  },
  inputFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  charCounter: {
    fontSize: 12,
  },
  pasteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  pasteText: {
    fontSize: 14,
    fontWeight: '500',
  },
  checkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  checkButtonDisabled: {
    opacity: 0.6,
  },
  checkButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  suggestionsContainer: {
    marginBottom: 24,
  },
  suggestionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    maxWidth: 180,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 12,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});