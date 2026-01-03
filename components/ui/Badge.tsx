import { View, Text } from 'react-native';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-white/10 text-white',
  success: 'bg-green-500/20 text-green-400',
  warning: 'bg-amber-500/20 text-amber-400',
  danger: 'bg-red-500/20 text-red-400',
  info: 'bg-blue-500/20 text-blue-400',
};

export function Badge({ children, variant = 'default' }: BadgeProps) {
  return (
    <View className={`px-2 py-1 rounded-full ${variantStyles[variant].split(' ')[0]}`}>
      <Text className={`text-xs font-medium ${variantStyles[variant].split(' ').slice(1).join(' ')}`}>
        {children}
      </Text>
    </View>
  );
}

