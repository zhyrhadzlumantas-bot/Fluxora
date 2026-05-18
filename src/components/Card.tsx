import { useColors } from '@/context/ThemeContext';
import { Layout, Shadows } from '@/constants/theme';
import React from 'react';
import { View, ViewProps } from 'react-native';

interface CardProps extends ViewProps {
  children: React.ReactNode;
}

export function Card({ children, style, ...props }: CardProps) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: Layout.borderRadius,
          padding: Layout.padding,
          ...Shadows.soft,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}
