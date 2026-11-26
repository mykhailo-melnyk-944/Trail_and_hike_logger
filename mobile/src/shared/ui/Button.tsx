import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing, typography } from './theme';

type Variant = 'primary' | 'secondary' | 'danger';
// large: the recording buttons, tapped outdoors, while walking or with gloves.
type Size = 'normal' | 'large';

type Props = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  // For a screen reader, when the short title says too little, e.g. "Stop".
  accessibilityLabel?: string;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'normal',
  disabled = false,
  accessibilityLabel,
}: Props) {
  const large = size === 'large';
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        large && styles.large,
        buttonStyles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
    >
      <Text
        style={[styles.text, textStyles[variant]]}
        // Large buttons sit three in a row; a long word shrinks a little instead of wrapping.
        numberOfLines={large ? 1 : undefined}
        adjustsFontSizeToFit={large}
        minimumFontScale={0.8}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // At least 48 dp high, the size Android recommends for anything tapped.
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm + spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  large: {
    minHeight: 56,
    paddingHorizontal: spacing.sm,
  },
  // Visible feedback for a tap, also in the sun where the ripple is hard to see.
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    ...typography.body,
    fontWeight: '600',
  },
});

// The outlined variants have a solid background, so they stay readable over the map.
const buttonStyles = StyleSheet.create({
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  danger: {
    borderWidth: 2,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
  },
});

const textStyles = StyleSheet.create({
  primary: {
    color: colors.onPrimary,
  },
  secondary: {
    color: colors.primary,
  },
  danger: {
    color: colors.danger,
  },
});
