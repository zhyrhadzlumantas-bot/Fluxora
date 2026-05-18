import React from 'react';
import { Text, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, ShoppingBag, Coffee, Car, Home, Wallet, Music } from 'lucide-react-native';
import { useBudget } from '@/context/BudgetContext';
import { formatCurrencyAmount } from '@/utils/format';
import { useColors } from '@/context/ThemeContext';

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  note?: string;
  receiptUrl?: string;
}

interface TransactionItemProps {
  transaction: Transaction;
}

export function TransactionItem({ transaction }: TransactionItemProps) {
  const { currency } = useBudget();
  const colors = useColors();
  const isIncome = transaction.type === 'income';
  const amountColor = isIncome ? colors.primary : colors.text;

  const size = 20;
  const cat = transaction.category.toLowerCase();
  let Icon;
  if (cat.includes('food') || cat.includes('dining') || cat.includes('coffee')) Icon = <Coffee size={size} color={colors.textMuted} />;
  else if (cat.includes('shopping') || cat.includes('amazon')) Icon = <ShoppingBag size={size} color={colors.textMuted} />;
  else if (cat.includes('transport') || cat.includes('car')) Icon = <Car size={size} color={colors.textMuted} />;
  else if (cat.includes('housing') || cat.includes('rent')) Icon = <Home size={size} color={colors.textMuted} />;
  else if (cat.includes('entertainment') || cat.includes('spotify')) Icon = <Music size={size} color={colors.textMuted} />;
  else Icon = <Wallet size={size} color={colors.textMuted} />;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
        {Icon}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 4 }}>{transaction.title}</Text>
        <Text style={{ fontSize: 14, color: colors.textMuted }}>{transaction.category}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: amountColor }} adjustsFontSizeToFit numberOfLines={1}>
          {isIncome ? '+' : '-'}{formatCurrencyAmount(Math.abs(transaction.amount), currency)}
        </Text>
      </View>
    </View>
  );
}
