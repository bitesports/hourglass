import { View, Pressable } from 'react-native';
import type { ViewProps, PressableProps } from 'react-native';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined';
}

interface PressableCardProps extends Omit<PressableProps, 'children'> {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined';
}

const variantStyles = {
  default: 'bg-background-secondary',
  elevated: 'bg-background-secondary shadow-lg shadow-black/20',
  outlined: 'bg-transparent border border-white/10',
};

export function Card({ children, variant = 'default', className, ...props }: CardProps) {
  return (
    <View
      className={`rounded-2xl p-4 ${variantStyles[variant]} ${className || ''}`}
      {...props}
    >
      {children}
    </View>
  );
}

export function PressableCard({ children, variant = 'default', ...props }: PressableCardProps) {
  return (
    <Pressable
      className={`rounded-2xl p-4 ${variantStyles[variant]} active:opacity-90`}
      {...props}
    >
      {children}
    </Pressable>
  );
}

