import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { Colors, Layout } from '@/constants/theme';
import { Card } from '@/components/Card';
import { ArrowLeft, MoreVertical, Coffee, Home, Car, Film } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useBudget } from '@/context/BudgetContext';
import { formatCurrencyAmount } from '@/utils/format';

export default function BudgetingScreen() {
  const router = useRouter();
  const { transactions, currency } = useBudget();
  
  const expenses = transactions.filter(t => t.type === 'expense');
  const incomes = transactions.filter(t => t.type === 'income');
  const totalExpense = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const totalIncome = incomes.reduce((acc, curr) => acc + curr.amount, 0);
  
  const totalAvailable = totalIncome;
  const totalRemaining = totalAvailable - totalExpense;
  const isOverBudget = totalRemaining < 0;

  // Group by category to show progress
  const categoryMap: { [key: string]: number } = {};
  expenses.forEach(tx => {
    categoryMap[tx.category] = (categoryMap[tx.category] || 0) + tx.amount;
  });

  const getIconForCategory = (cat: string) => {
    const c = cat.toLowerCase();
    if (c.includes('food') || c.includes('coffee') || c.includes('dining')) return Coffee;
    if (c.includes('house') || c.includes('rent')) return Home;
    if (c.includes('transport') || c.includes('car')) return Car;
    return Film; // default
  };

  const getColorForIndex = (index: number) => {
    const colors = [Colors.primary, '#a78bfa', Colors.danger, '#9ca3af', '#fca5a5', '#60a5fa'];
    return colors[index % colors.length];
  };

  const budgets = Object.entries(categoryMap).map(([name, spent], index) => {
    // If there's income, progress is spent vs total income. Otherwise, it's just 100% full.
    const limit = totalAvailable > 0 ? totalAvailable : (totalExpense > 0 ? totalExpense : 1); 
    const color = spent > limit ? Colors.danger : getColorForIndex(index);
    return {
      name,
      spent,
      total: limit,
      color,
      icon: getIconForCategory(name),
    };
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <ArrowLeft size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Budgets</Text>
        <TouchableOpacity style={styles.iconBtn}>
          <MoreVertical size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        
        <Card style={styles.remainingCard}>
          <Text style={styles.remainingLabel}>Remaining Balance (out of {formatCurrencyAmount(totalAvailable, currency)})</Text>
          <Text style={[styles.remainingAmount, isOverBudget && { color: Colors.danger }]} adjustsFontSizeToFit numberOfLines={1}>{formatCurrencyAmount(totalRemaining, currency)}</Text>
          <View style={[styles.badge, isOverBudget && { backgroundColor: 'rgba(248, 113, 113, 0.1)' }]}>
            <Text style={[styles.badgeText, isOverBudget && { color: Colors.danger }]}>
              {isOverBudget ? '↓ Exceeded budget' : '↗ On track this month'}
            </Text>
          </View>
        </Card>

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Categories</Text>
          <TouchableOpacity>
            <Text style={styles.editLink}>Edit</Text>
          </TouchableOpacity>
        </View>

        {budgets.map((budget, index) => {
          const Icon = budget.icon;
          const perc = (budget.spent / budget.total) * 100;
          const left = budget.total - budget.spent;
          
          return (
            <Card key={index} style={styles.budgetCard}>
              <View style={styles.budgetTop}>
                <View style={styles.iconWrapper}>
                   <Icon size={20} color={Colors.textMuted} />
                </View>
                <View style={styles.budgetInfo}>
                  <Text style={styles.budgetName}>{budget.name}</Text>
                  <Text style={styles.budgetPerc}>{Math.round(perc)}% spent</Text>
                </View>
                <View style={styles.budgetAmounts}>
                  <Text style={styles.budgetSpent}>{formatCurrencyAmount(budget.spent, currency)}</Text>
                  <Text style={[styles.budgetLeft, { color: budget.color }]}>{Math.round(perc)}% of income</Text>
                </View>
              </View>

              <View style={styles.progressContainer}>
                <View style={[styles.progressBar, { width: `${perc}%`, backgroundColor: budget.color }]} />
              </View>
            </Card>
          );
        })}
        
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Layout.padding,
    marginBottom: 24,
  },
  iconBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  content: {
    paddingHorizontal: Layout.padding,
  },
  remainingCard: {
    alignItems: 'center',
    paddingVertical: 32,
    marginBottom: 32,
  },
  remainingLabel: {
    fontSize: 14,
    color: Colors.textMuted,
    marginBottom: 8,
  },
  remainingAmount: {
    fontSize: 48,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 12,
  },
  badge: {
    backgroundColor: 'rgba(74, 222, 128, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  badgeText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  listTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  editLink: {
    color: Colors.primary,
    fontWeight: '500',
  },
  budgetCard: {
    marginBottom: 16,
    padding: 20,
  },
  budgetTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  budgetInfo: {
    flex: 1,
  },
  budgetName: {
    fontSize: 16,
    color: Colors.text,
    marginBottom: 4,
  },
  budgetPerc: {
    fontSize: 14,
    color: Colors.textMuted,
    fontFamily: 'monospace',
  },
  budgetAmounts: {
    alignItems: 'flex-end',
  },
  budgetSpent: {
    fontSize: 14,
    color: Colors.text,
    marginBottom: 4,
  },
  budgetLeft: {
    fontSize: 12,
    fontWeight: '500',
  },
  progressContainer: {
    height: 6,
    backgroundColor: Colors.background,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
});
