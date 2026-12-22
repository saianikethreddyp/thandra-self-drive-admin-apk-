import type { TextStyle } from 'react-native';

// Paper and teal: cool off-white surfaces, one deep teal accent for the primary action and the selection.
// Surfaces stay neutral; the white number plate is the one bright object.
export const colors = {
  bg: '#F5F6F7',
  surface: '#FFFFFF',
  raised: '#EEF0F2',
  text: '#14181F',
  textSecondary: '#4B5563',
  textMuted: '#6B7280',
  placeholder: '#9CA3AF',
  hairline: 'rgba(20,24,31,0.08)',
  control: '#D1D5DB',

  accent: '#0F5E57', // 7:1 on white
  accentTint: '#E6F2F0',
  ink: '#0F5E57', // primary buttons
  onInk: '#FFFFFF',

  amber: '#B45309',
  amberTint: '#FFFBEB',
  success: '#15803D',
  danger: '#DC2626',
  dangerFill: '#DC2626',
  dangerTint: '#FEF2F2',
  dangerBorder: '#FECACA',

  plate: '#FFFFFF',
  plateInk: '#111111',
  overlay: 'rgba(15,23,42,0.45)',
};

// 4px grid
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 6, control: 12, card: 20, sheet: 24, pill: 999 };

// One family per weight (fontWeight alone does not pick a file on Android).
export const font = {
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  mono: 'JetBrainsMono_500Medium',
};

export const type = {
  title: { fontFamily: font.medium, fontSize: 26, lineHeight: 32, letterSpacing: -0.4, color: colors.text },
  heading: { fontFamily: font.medium, fontSize: 17, lineHeight: 24, color: colors.text },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: colors.text },
  secondary: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  label: { fontFamily: font.medium, fontSize: 15, lineHeight: 20, color: colors.text },
  caption: { fontFamily: font.regular, fontSize: 13, lineHeight: 20, color: colors.textMuted },
  button: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20 },
  mono: { fontFamily: font.mono, fontSize: 14, lineHeight: 20, color: colors.text },
} satisfies Record<string, TextStyle>;

export type TypeName = keyof typeof type;
