import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

interface IconButtonProps {
  label: string;
  onPress: () => void;
  children: ReactNode;
  selected?: boolean;
}

export function IconButton({ label, onPress, children, selected = false }: IconButtonProps) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
    hitSlop={5} onPress={onPress} className="h-[38px] w-[38px] items-center justify-center rounded-full border border-line bg-surf">
    {children}
  </Pressable>;
}
