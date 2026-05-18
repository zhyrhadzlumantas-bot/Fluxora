import React, { useState } from 'react';
import { Text, View, ScrollView, TouchableOpacity, Dimensions, RefreshControl } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Layout } from '@/constants/theme';
import { useBudget } from '@/context/BudgetContext';
import { Card } from '@/components/Card';
import { TransactionItem } from '@/components/TransactionItem';
import { formatCurrencyAmount } from '@/utils/format';
import { ArrowUpRight, ArrowDownRight, Bell, Coffee, Home, Car, Film } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { LineChart } from 'react-native-chart-kit';
import { useColors } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';

export default function DashboardScreen() {
  const { user } = useAuth();
  const { balance, transactions, currency } = useBudget();
  const router = useRouter();
  const colors = useColors();
  const [refreshing, setRefreshing] = useState(false);
  
  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    // Simulate a network request
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);
  
  const income = transactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
  const expense = transactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
  const recentTransactions = transactions.slice(0, 3); // Just show top 3

  const screenWidth = Dimensions.get('window').width;

  // Calculate spending for the last 6 months
  const today = new Date();
  const last6Months = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - (5 - i), 1);
    return {
      month: d.getMonth(),
      year: d.getFullYear(),
      label: d.toLocaleDateString('en-US', { month: 'short' }),
    };
  });

  const expenseTransactions = transactions.filter(t => t.type === 'expense');

  const monthlyData = last6Months.map(m => {
    const monthTx = expenseTransactions.filter(tx => {
      const d = new Date(tx.date);
      return d.getMonth() === m.month && d.getFullYear() === m.year;
    });
    return monthTx.reduce((acc, curr) => acc + curr.amount, 0);
  });

  // Ensure there's at least one non-zero value, or default to some scale so the chart doesn't crash/look empty
  const chartData = {
    labels: last6Months.map(m => m.label),
    datasets: [{ data: monthlyData.some(d => d > 0) ? monthlyData : [0, 0, 0, 0, 0, 0] }]
  };

  // --- Budget section data ---
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpense = expense;
  const totalAvailable = totalIncome;
  const totalRemaining = totalAvailable - totalExpense;
  const isOverBudget = totalRemaining < 0;

  const categoryMap: { [key: string]: number } = {};
  expenseTransactions.forEach(tx => {
    categoryMap[tx.category] = (categoryMap[tx.category] || 0) + tx.amount;
  });

  const getIconForCategory = (cat: string) => {
    const c = cat.toLowerCase();
    if (c.includes('food') || c.includes('coffee') || c.includes('dining')) return Coffee;
    if (c.includes('house') || c.includes('rent')) return Home;
    if (c.includes('transport') || c.includes('car')) return Car;
    return Film;
  };

  const budgetColors = [colors.primary, '#a78bfa', colors.danger, '#9ca3af', '#fca5a5', '#60a5fa'];
  const budgets = Object.entries(categoryMap).map(([name, spent], index) => {
    const limit = totalAvailable > 0 ? totalAvailable : (totalExpense > 0 ? totalExpense : 1);
    const color = spent > limit ? colors.danger : budgetColors[index % budgetColors.length];
    return { name, spent, total: limit, color, icon: getIconForCategory(name) };
  });

  const s = {
    container: { flex: 1, backgroundColor: colors.background } as const,
    scrollContent: { padding: Layout.padding, paddingTop: 60 } as const,
    header: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, marginBottom: 32 },
    greeting: { fontSize: 14, color: colors.textMuted, marginBottom: 4 },
    userName: { fontSize: 24, fontWeight: 'bold' as const, color: colors.text },
    iconButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, justifyContent: 'center' as const, alignItems: 'center' as const, borderWidth: 1, borderColor: colors.border },
    heroSection: { alignItems: 'center' as const, marginBottom: 32 },
    balanceLabel: { fontSize: 14, color: colors.textMuted, marginBottom: 8 },
    balanceAmount: { fontSize: 48, fontWeight: 'bold' as const, color: colors.text, letterSpacing: -1 },
    statsContainer: { flexDirection: 'row' as const, gap: 16, marginBottom: 32 },
    statCard: { flex: 1, padding: 20 },
    iconWrapper: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center' as const, alignItems: 'center' as const, marginBottom: 12 },
    statLabel: { fontSize: 14, color: colors.textMuted, marginBottom: 4 },
    statValue: { fontSize: 20, fontWeight: '600' as const, color: colors.text },
    section: { marginBottom: 24 },
    sectionHeader: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, marginBottom: 16 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold' as const, color: colors.text },
    seeAll: { fontSize: 14, color: colors.primary, fontWeight: '500' as const },
    chartCard: { justifyContent: 'center' as const, alignItems: 'center' as const, paddingVertical: 10 },
    remainingCard: { alignItems: 'center' as const, paddingVertical: 24, marginBottom: 12 },
    remainingLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
    remainingAmount: { fontSize: 36, fontWeight: 'bold' as const, color: colors.text, marginBottom: 10 },
    budgetBadge: { backgroundColor: 'rgba(74, 222, 128, 0.1)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16 },
    budgetBadgeText: { color: colors.primary, fontSize: 12, fontWeight: '600' as const },
    budgetCard: { marginBottom: 12, padding: 16 },
    budgetTop: { flexDirection: 'row' as const, alignItems: 'center' as const, marginBottom: 12 },
    budgetIconWrapper: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.background, justifyContent: 'center' as const, alignItems: 'center' as const, marginRight: 12 },
    budgetInfo: { flex: 1 },
    budgetName: { fontSize: 14, color: colors.text, marginBottom: 2, fontWeight: '500' as const },
    budgetPerc: { fontSize: 12, color: colors.textMuted },
    budgetAmounts: { alignItems: 'flex-end' as const },
    budgetSpent: { fontSize: 13, color: colors.text, marginBottom: 2 },
    budgetLeft: { fontSize: 11, fontWeight: '500' as const },
    progressContainer: { height: 5, backgroundColor: colors.background, borderRadius: 3, overflow: 'hidden' as const },
    progressBar: { height: '100%' as any, borderRadius: 3 },
    historyCard: { padding: 0, paddingHorizontal: 16 },
  };

  return (
    <View style={s.container}>
      <ScrollView 
        contentContainerStyle={s.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        
        <View style={s.header}>
          <Text style={{ fontSize: 28, fontWeight: 'bold', color: colors.primary, letterSpacing: -1 }}>Budgify</Text>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={s.greeting}>Welcome back,</Text>
            <Text style={s.userName}>{user?.displayName || 'Dariru'}</Text>
          </View>
        </View>

        <Animated.View entering={FadeInDown.delay(100).springify()} style={s.heroSection}>
          <Text style={s.balanceLabel}>Total Balance</Text>
          <Text style={s.balanceAmount} adjustsFontSizeToFit numberOfLines={1}>{formatCurrencyAmount(balance, currency)}</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).springify()} style={s.statsContainer}>
          <Card style={s.statCard}>
            <View style={[s.iconWrapper, { backgroundColor: 'rgba(74, 222, 128, 0.1)' }]}>
              <ArrowDownRight size={20} color={colors.primary} />
            </View>
            <Text style={s.statLabel}>Income</Text>
            <Text style={[s.statValue, { color: colors.primary }]} adjustsFontSizeToFit numberOfLines={1}>+{formatCurrencyAmount(income, currency)}</Text>
          </Card>
          
          <Card style={s.statCard}>
            <View style={[s.iconWrapper, { backgroundColor: 'rgba(248, 113, 113, 0.1)' }]}>
              <ArrowUpRight size={20} color={colors.danger} />
            </View>
            <Text style={s.statLabel}>Expenses</Text>
            <Text style={s.statValue} adjustsFontSizeToFit numberOfLines={1}>-{formatCurrencyAmount(expense, currency)}</Text>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).springify()} style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Monthly Spending</Text>
          </View>
          <Card style={{ justifyContent: 'center', alignItems: 'center', paddingVertical: 10, overflow: 'hidden' }}>
           <View style={{ alignItems: 'center' }}>
             <LineChart
               data={chartData}
               width={screenWidth - Layout.padding * 4}
               height={180}
               yAxisLabel="₱"
               chartConfig={{
                 backgroundColor: colors.surface,
                 backgroundGradientFrom: colors.surface,
                 backgroundGradientTo: colors.surface,
                 decimalPlaces: 0,
                 color: (opacity = 1) => `rgba(248, 113, 113, ${opacity})`,
                 labelColor: (opacity = 1) => colors.textMuted,
                 style: { borderRadius: 16 },
                 propsForDots: { r: "4", strokeWidth: "2", stroke: colors.background }
               }}
               bezier
               style={{ borderRadius: 16 }}
             />
           </View>
        </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(400).springify()} style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Budget Overview</Text>
          </View>
          <Card style={s.remainingCard}>
            <Text style={s.remainingLabel}>Remaining Balance (of {formatCurrencyAmount(totalAvailable, currency)})</Text>
            <Text style={[s.remainingAmount, isOverBudget && { color: colors.danger }]} adjustsFontSizeToFit numberOfLines={1}>
              {formatCurrencyAmount(totalRemaining, currency)}
            </Text>
            <View style={[s.budgetBadge, isOverBudget && { backgroundColor: 'rgba(248, 113, 113, 0.1)' }]}>
              <Text style={[s.budgetBadgeText, isOverBudget && { color: colors.danger }]}>
                {isOverBudget ? '↓ Exceeded budget' : '↗ On track this month'}
              </Text>
            </View>
          </Card>

          {budgets.map((budget, index) => {
            const Icon = budget.icon;
            const perc = Math.min((budget.spent / budget.total) * 100, 100);
            const left = budget.total - budget.spent;
            return (
              <Animated.View key={index} entering={FadeInDown.delay(500 + index * 50).springify()}>
                <Card style={s.budgetCard}>
                  <View style={s.budgetTop}>
                    <View style={s.budgetIconWrapper}>
                      <Icon size={18} color={colors.textMuted} />
                    </View>
                    <View style={s.budgetInfo}>
                      <Text style={s.budgetName}>{budget.name}</Text>
                      <Text style={s.budgetPerc}>{Math.round(perc)}% spent</Text>
                    </View>
                    <View style={s.budgetAmounts}>
                      <Text style={s.budgetSpent}>{formatCurrencyAmount(budget.spent, currency)}</Text>
                      <Text style={[s.budgetLeft, { color: budget.color }]}>
                        {Math.round(perc)}% of income
                      </Text>
                    </View>
                  </View>
                  <View style={s.progressContainer}>
                    <View style={[s.progressBar, { width: `${perc}%`, backgroundColor: budget.color }]} />
                  </View>
                </Card>
              </Animated.View>
            );
          })}
        </Animated.View>

        {/* Extra space for tab bar */}
        {/* Extra space for tab bar */}
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}
