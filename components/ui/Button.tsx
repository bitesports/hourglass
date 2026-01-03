import { Pressable, Text, ActivityIndicator, View } from 'react-native';
import { forwardRef } from 'react';
import type { PressableProps } from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
}

const variantStyles: Record<ButtonVariant, { base: string; pressed: string; text: string }> = {
  primary: {
    base: 'bg-primary-600',
    pressed: 'bg-primary-700',
    text: 'text-white',
  },
  secondary: {
    base: 'bg-accent-500',
    pressed: 'bg-accent-600',
    text: 'text-white',
  },
  outline: {
    base: 'bg-transparent border-2 border-primary-500',
    pressed: 'bg-primary-500/10',
    text: 'text-primary-500',
  },
  ghost: {
    base: 'bg-transparent',
    pressed: 'bg-white/10',
    text: 'text-white',
  },
  danger: {
    base: 'bg-red-600',
    pressed: 'bg-red-700',
    text: 'text-white',
  },
};

const sizeStyles: Record<ButtonSize, { container: string; text: string }> = {
  sm: {
    container: 'px-3 py-2 rounded-lg',
    text: 'text-sm',
  },
  md: {
    container: 'px-5 py-3 rounded-xl',
    text: 'text-base',
  },
  lg: {
    container: 'px-6 py-4 rounded-xl',
    text: 'text-lg',
  },
};

export const Button = forwardRef<View, ButtonProps>(({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconPosition = 'left',
  disabled,
  ...props
}, ref) => {
  const variantStyle = variantStyles[variant];
  const sizeStyle = sizeStyles[size];

  return (
    <Pressable
      ref={ref}
      disabled={disabled || loading}
      className={`
        flex-row items-center justify-center
        ${sizeStyle.container}
        ${variantStyle.base}
        ${disabled || loading ? 'opacity-50' : ''}
      `}
      style={({ pressed }) => [
        pressed && !disabled && { opacity: 0.9 },
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? '#3b82f6' : 'white'} />
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <View className="mr-2">{icon}</View>
          )}
          <Text className={`font-semibold ${sizeStyle.text} ${variantStyle.text}`}>
            {children}
          </Text>
          {icon && iconPosition === 'right' && (
            <View className="ml-2">{icon}</View>
          )}
        </>
      )}
    </Pressable>
  );
});

Button.displayName = 'Button';

