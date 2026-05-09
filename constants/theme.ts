/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 */

import { Platform } from 'react-native';

const tintColorLight = '#0a7ea4';
// Изменено: теперь в тёмной теме используется тот же синий, но можно выбрать другой яркий цвет
const tintColorDark = '#0a7ea4'; // было '#fff' — меняем на читаемый

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
    success: '#34C759',
    warning: '#FF9500',
    error: '#FF3B30',
    cardBackground: '#F2F2F7',
    border: '#C6C6C8',
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark, // теперь не белый, а синий
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    success: '#30D158',
    warning: '#FF9F0A',
    error: '#FF453A',
    cardBackground: '#1C1C1E',
    border: '#38383A',
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});