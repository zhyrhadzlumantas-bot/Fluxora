import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { TrendingUp } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

export default function SplashScreen() {
  const router = useRouter();

  useEffect(() => {
    // Navigate to login after 2 seconds
    const timer = setTimeout(() => {
      router.replace('/(auth)/login');
    }, 2000);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Animated.View entering={FadeInDown.duration(1000)} style={styles.logoContainer}>
          <View style={styles.iconWrapper}>
            <TrendingUp size={48} color={Colors.primary} strokeWidth={2.5} />
          </View>
        </Animated.View>
        
        <Animated.Text entering={FadeIn.delay(500).duration(1000)} style={styles.brandName}>
          Budgify
        </Animated.Text>
        <Animated.Text entering={FadeIn.delay(800).duration(1000)} style={styles.tagline}>
          Master your finances with clarity and precision.
        </Animated.Text>
      </View>

      <Animated.View entering={FadeIn.delay(1200)} style={styles.footer}>
        <Text style={styles.footerText}>POWERED BY PRECISION</Text>
        <View style={styles.dot} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 48,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 24,
  },
  iconWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#1f2922',
  },
  brandName: {
    fontSize: 40,
    fontWeight: 'bold',
    color: Colors.text,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 16,
    color: Colors.textMuted,
    marginTop: 12,
    textAlign: 'center',
    maxWidth: 240,
    lineHeight: 24,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 2,
    color: Colors.textMuted,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
});
