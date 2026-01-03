import { View, Image, Text } from 'react-native';

interface AvatarProps {
  source?: string | null;
  name?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeStyles = {
  sm: { container: 'w-8 h-8', text: 'text-xs' },
  md: { container: 'w-12 h-12', text: 'text-base' },
  lg: { container: 'w-16 h-16', text: 'text-xl' },
  xl: { container: 'w-24 h-24', text: 'text-3xl' },
};

export function Avatar({ source, name, size = 'md' }: AvatarProps) {
  const sizeStyle = sizeStyles[size];

  // Get initials from name
  const initials = name
    ? name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?';

  if (source) {
    return (
      <Image
        source={{ uri: source }}
        className={`${sizeStyle.container} rounded-full bg-background-tertiary`}
      />
    );
  }

  return (
    <View className={`${sizeStyle.container} rounded-full bg-primary-600 items-center justify-center`}>
      <Text className={`${sizeStyle.text} font-bold text-white`}>{initials}</Text>
    </View>
  );
}

