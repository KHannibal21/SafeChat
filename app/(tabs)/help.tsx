import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import {
  Alert,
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

// Контакты для Казахстана (только русский язык)
const HELP_CONTACTS = [
  {
    id: '1',
    title: 'Детская линия "150"',
    phone: '150',
    description: 'Круглосуточно, анонимно, бесплатно (для детей и подростков)',
    icon: 'call',
  },
  {
    id: '2',
    title: 'Национальный центр помощи детям',
    phone: '111',
    description: 'Поддержка детей в трудной ситуации',
    icon: 'chatbubbles',
  },
  {
    id: '3',
    title: 'Полиция (экстренная помощь)',
    phone: '102',
    description: 'При угрозе жизни и здоровью',
    icon: 'shield',
  },
];

// Полезные ссылки (Казахстан, русский язык)
const USEFUL_LINKS = [
  {
    id: '1',
    title: 'Кибербуллинг: что нужно знать родителям',
    url: 'https://www.unicef.org/kazakhstan/ru/кибербуллинг-что-нужно-знать',
    icon: 'information-circle',
  },
  {
    id: '2',
    title: 'Безопасность детей в интернете (ЮНИСЕФ)',
    url: 'https://www.unicef.org/kazakhstan/ru/безопасность-детей-в-интернете',
    icon: 'shield',
  },
  {
    id: '3',
    title: 'Как сообщить о кибербуллинге в Казахстане',
    url: 'https://kaspersky.kz/blog/cyberbullying-kz/',
    icon: 'flag',
  },
];

export default function HelpScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  // Анимация появления элементов
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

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
  }, []);

  const handleCall = (phone: string) => {
    Alert.alert(
      'Подтверждение звонка',
      `Позвонить по номеру ${phone}?`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Позвонить',
          onPress: () => {
            Linking.openURL(`tel:${phone}`).catch(() => {
              Alert.alert('Ошибка', 'Не удалось совершить звонок');
            });
          },
        },
      ]
    );
  };

  const handleCopyPhone = (phone: string) => {
    Clipboard.setString(phone);
    Alert.alert('Скопировано', 'Номер скопирован в буфер обмена');
  };

  const handleShareContact = async (title: string, phone: string) => {
    try {
      await Share.share({
        message: `${title}: ${phone}`,
      });
    } catch (error) {
      console.log('Ошибка при попытке поделиться', error);
    }
  };

  const handleOpenLink = (url: string) => {
    Linking.openURL(url).catch(() => {
      Alert.alert('Ошибка', 'Не удалось открыть ссылку');
    });
  };

  const handleShareLink = async (title: string, url: string) => {
    try {
      await Share.share({
        message: `${title}\n${url}`,
      });
    } catch (error) {
      console.log('Ошибка при попытке поделиться', error);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <Text style={[styles.title, { color: colors.text }]}>Помощь и поддержка</Text>
        <Text style={[styles.subtitle, { color: colors.icon }]}>
          Ты не один. Мы собрали ресурсы, которые помогут справиться с травлей.
        </Text>
      </Animated.View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Карточка: что делать при кибербуллинге */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <View style={[styles.card, { backgroundColor: colors.cardBackground }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="alert-circle" size={24} color={colors.tint} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Что делать, если столкнулся с травлей?
              </Text>
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.cardText, { color: colors.icon }]}>
                • Не отвечай агрессией в ответ.{'\n'}
                • Сохрани доказательства (скриншоты).{'\n'}
                • Заблокируй обидчика.{'\n'}
                • Расскажи тому, кому доверяешь: родителям, учителю, другу.{'\n'}
                • Обратись за профессиональной помощью.
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Экстренная кнопка */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <TouchableOpacity
            style={[styles.emergencyButton, { backgroundColor: colors.error }]}
            onPress={() => handleCall('102')}
            activeOpacity={0.8}
          >
            <Ionicons name="alert-circle" size={24} color="#fff" />
            <Text style={styles.emergencyText}>Экстренный вызов (102)</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Раздел: куда позвонить */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>📞 Куда позвонить</Text>
        </Animated.View>
        {HELP_CONTACTS.map((contact, index) => (
          <Animated.View
            key={contact.id}
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            <View style={[styles.contactItem, { backgroundColor: colors.cardBackground }]}>
              <View style={[styles.iconCircle, { backgroundColor: colors.tint + '20' }]}>
                <Ionicons name={contact.icon as any} size={22} color={colors.tint} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={[styles.contactTitle, { color: colors.text }]}>{contact.title}</Text>
                <Text style={[styles.contactPhone, { color: colors.tint }]}>{contact.phone}</Text>
                <Text style={[styles.contactDescription, { color: colors.icon }]}>{contact.description}</Text>
              </View>
              <View style={styles.contactActions}>
                <TouchableOpacity onPress={() => handleCall(contact.phone)} style={styles.actionButton}>
                  <Ionicons name="call" size={20} color={colors.tint} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleCopyPhone(contact.phone)} style={styles.actionButton}>
                  <Ionicons name="copy" size={20} color={colors.tint} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleShareContact(contact.title, contact.phone)} style={styles.actionButton}>
                  <Ionicons name="share-social" size={20} color={colors.tint} />
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        ))}

        {/* Раздел: полезные ссылки */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>🌐 Полезные материалы</Text>
        </Animated.View>
        {USEFUL_LINKS.map((link, index) => (
          <Animated.View
            key={link.id}
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            <View style={[styles.linkItem, { backgroundColor: colors.cardBackground }]}>
              <View style={[styles.iconCircle, { backgroundColor: colors.tint + '20' }]}>
                <Ionicons name={link.icon as any} size={22} color={colors.tint} />
              </View>
              <Text style={[styles.linkTitle, { color: colors.text }]}>{link.title}</Text>
              <View style={styles.linkActions}>
                <TouchableOpacity onPress={() => handleOpenLink(link.url)} style={styles.actionButton}>
                  <Ionicons name="open-outline" size={20} color={colors.tint} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleShareLink(link.title, link.url)} style={styles.actionButton}>
                  <Ionicons name="share-social" size={20} color={colors.tint} />
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        ))}

        {/* Блок поддержки */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <View style={[styles.supportBox, { backgroundColor: colors.tint + '10' }]}>
            <Ionicons name="heart" size={24} color={colors.tint} />
            <Text style={[styles.supportText, { color: colors.text }]}>
              Помни: травля — это не твоя вина. Ты заслуживаешь уважения и безопасности.
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  header: {
    marginTop: 20,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  card: {
    borderRadius: 20,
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
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  cardContent: {
    paddingLeft: 32,
  },
  cardText: {
    fontSize: 15,
    lineHeight: 22,
  },
  emergencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    marginBottom: 24,
    gap: 8,
  },
  emergencyText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    marginTop: 8,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactInfo: {
    flex: 1,
    gap: 4,
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  contactPhone: {
    fontSize: 15,
    fontWeight: '500',
  },
  contactDescription: {
    fontSize: 13,
  },
  contactActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    gap: 12,
  },
  linkTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  linkActions: {
    flexDirection: 'row',
    gap: 8,
  },
  supportBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 24,
    marginTop: 16,
    gap: 12,
  },
  supportText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
});