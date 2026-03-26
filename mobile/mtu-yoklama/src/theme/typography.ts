export const fontSize = {
  h1: 28,
  h2: 22,
  h3: 18,
  body: 16,
  bodySmall: 15,
  caption: 14,
  small: 12,
  micro: 10,
} as const;

export const fontWeight = {
  bold: '700' as const,
  semibold: '600' as const,
  medium: '500' as const,
  regular: '400' as const,
};

export const lineHeight = {
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.75,
} as const;

export type FontSize = keyof typeof fontSize;
