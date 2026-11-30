// Token không đổi theo chủ đề. Nguồn: .claude/skills/futureboxes-ui/references/tokens.md
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 12: 48 } as const;

export const radius = { sm: 8, md: 12, card: 20, sheet: 28, full: 999 } as const;

export const fontFamily = {
  regular: 'BeVietnamPro_400Regular',
  semibold: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
} as const;

const make = (fontSize: number, lineHeight: number, family: string, letterSpacing = 0) =>
  ({ fontFamily: family, fontSize, lineHeight, letterSpacing }) as const;

export const type = {
  display: make(32, 44, fontFamily.bold, -0.2),
  title: make(24, 34, fontFamily.bold),
  heading: make(20, 28, fontFamily.semibold),
  body: make(16, 24, fontFamily.regular),
  bodyLg: make(17, 26, fontFamily.regular),
  bodyStrong: make(16, 24, fontFamily.semibold),
  label: make(14, 20, fontFamily.semibold, 0.1),
  caption: make(12, 16, fontFamily.regular, 0.2),
  countdownLg: { ...make(40, 48, fontFamily.bold), fontVariant: ['tabular-nums'] as const },
  countdownSm: { ...make(14, 20, fontFamily.semibold), fontVariant: ['tabular-nums'] as const },
} as const;

export type TypeVariant = keyof typeof type;

export const motion = {
  press: 100,
  fast: 150,
  base: 200,
  slow: 300,
  reveal: 1500,
  celebrate: 2500,
  breathe: 3000,
} as const;

// Dùng với Easing.bezier(...ease.enter) trong Reanimated.
export const ease = {
  enter: [0, 0, 0.2, 1],
  exit: [0.4, 0, 1, 1],
  standard: [0.4, 0, 0.2, 1],
} as const;

export const spring = { soft: { stiffness: 180, damping: 18 } } as const;

export const opacity = { disabled: 0.4, pressed: 0.85, hint: 0.6, skeletonMin: 0.5, skeletonMax: 0.9 } as const;

export const minTouch = 44;
/** maxFontSizeMultiplier cho thẻ hộp và nút. */
export const maxFontScale = 1.3;
/** Độ rộng tối đa của nội dung trên màn hình rộng (home.md mục 7). */
export const maxContentWidth = 600;
