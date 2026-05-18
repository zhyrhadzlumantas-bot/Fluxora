import { useColors } from '@/context/ThemeContext';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Clock, Home, PieChart, Plus, Settings } from 'lucide-react-native';
import React from 'react';
import { Platform, TouchableOpacity, View } from 'react-native';

const VISIBLE_TABS = ['index', 'history', 'add', 'analytics', 'profile'];

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const colors = useColors();

  return (
    <View
      style={{
        flexDirection: 'row',
        height: Platform.OS === 'ios' ? 88 : 70,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingBottom: Platform.OS === 'ios' ? 24 : 8,
        paddingTop: 8,
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
      }}
    >
      {state.routes
        .filter(route => VISIBLE_TABS.includes(route.name))
        .map((route) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === state.routes.findIndex(r => r.name === route.name);

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({ type: 'tabLongPress', target: route.key });
          };

          const color = isFocused ? colors.primary : colors.textMuted;

          let Icon = Home;
          if (route.name === 'index') Icon = Home;
          else if (route.name === 'history') Icon = Clock;
          else if (route.name === 'add') Icon = Plus;
          else if (route.name === 'analytics') Icon = PieChart;
          else if (route.name === 'profile') Icon = Settings;

          if (route.name === 'add') {
            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                testID={(options as any).tabBarButtonTestID}
                onPress={onPress}
                onLongPress={onLongPress}
                style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: colors.primary,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginBottom: Platform.OS === 'ios' ? 16 : 24,
                    shadowColor: colors.primary,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    elevation: 8,
                  }}
                >
                <Plus size={32} color="#ffffff" />
                </View>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={(options as any).tabBarButtonTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
              activeOpacity={0.7}
            >
              <Icon size={24} color={color} />
            </TouchableOpacity>
          );
        })}
    </View>
  );
}
