import { TextInput, View, Text } from 'react-native';
import { forwardRef } from 'react';
import type { TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<TextInput, InputProps>(({
  label,
  error,
  leftIcon,
  rightIcon,
  ...props
}, ref) => {
  return (
    <View className="w-full">
      {label && (
        <Text className="text-white/80 text-sm font-medium mb-2">{label}</Text>
      )}
      <View className={`
        flex-row items-center
        bg-background-tertiary
        border-2 ${error ? 'border-red-500' : 'border-transparent'}
        rounded-xl px-4 py-3
      `}>
        {leftIcon && <View className="mr-3">{leftIcon}</View>}
        <TextInput
          ref={ref}
          className="flex-1 text-white text-base"
          placeholderTextColor="rgba(255,255,255,0.4)"
          {...props}
        />
        {rightIcon && <View className="ml-3">{rightIcon}</View>}
      </View>
      {error && (
        <Text className="text-red-500 text-sm mt-1">{error}</Text>
      )}
    </View>
  );
});

Input.displayName = 'Input';

