import React, { useEffect } from 'react';
import { Stack as ExpoStack, useRouter as useExpoRouter, useSegments as useExpoSegments } from 'expo-router';
import { BudgetProvider } from '@/context/BudgetContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider, useThemeContext } from '@/context/ThemeContext';
import { Colors } from '@/constants/theme';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import Toast from 'react-native-toast-message';

function RootLayoutNav() {
  const { user, loading } = useAuth();
  const segments = useExpoSegments();
  const router = useExpoRouter();
  const { colors, isDark } = useThemeContext(); // must be before any early return

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <BudgetProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ExpoStack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <ExpoStack.Screen name="(auth)" />
        <ExpoStack.Screen name="(tabs)" />
        <ExpoStack.Screen name="index" redirect={true} />
        <ExpoStack.Screen name="+not-found" />
      </ExpoStack>
      <Toast />
    </BudgetProvider>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </ThemeProvider>
  );
}
