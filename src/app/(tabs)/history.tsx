import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Layout } from '@/constants/theme';
import { useBudget } from '@/context/BudgetContext';
import { TransactionItem } from '@/components/TransactionItem';
import { Search, Filter } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useColors } from '@/context/ThemeContext';

const FILTER_OPTIONS = ['All', 'Income', 'Expense', 'Weekly'];

export default function HistoryScreen() {
  const router = useRouter();
  const { transactions } = useBudget();
  const colors = useColors();
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  const filteredTransactions = transactions.filter(tx => {
    if (activeFilter === 'Income' && tx.type !== 'income') return false;
    if (activeFilter === 'Expense' && tx.type !== 'expense') return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return tx.title.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: 60 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Layout.padding, marginBottom: 24 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: colors.text }}>History</Text>
      </View>

      <View style={{ paddingHorizontal: Layout.padding, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: Layout.borderRadius, height: 44, borderWidth: 1, borderColor: colors.border }}>
          <Search size={20} color={colors.textMuted} style={{ paddingHorizontal: 12 }} />
          <TextInput
            style={{ flex: 1, color: colors.text, fontSize: 16 }}
            placeholder="Search transactions..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <View style={{ marginBottom: 16 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Layout.padding, gap: 8 }}>
          {FILTER_OPTIONS.map(filter => (
            <TouchableOpacity
              key={filter}
              style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: activeFilter === filter ? colors.primary : colors.surface, borderWidth: 1, borderColor: activeFilter === filter ? colors.primary : colors.border }}
              onPress={() => setActiveFilter(filter)}
            >
              <Text style={{ color: activeFilter === filter ? '#000' : colors.textMuted, fontWeight: '500' }}>{filter}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView 
        contentContainerStyle={{ paddingHorizontal: Layout.padding }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 12 }}>Recent Transactions</Text>
          <View style={{ backgroundColor: colors.surface, borderRadius: Layout.borderRadius, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.border }}>
            {filteredTransactions.map((tx, index) => (
              <Animated.View key={tx.id || index.toString()} entering={FadeInDown.delay(index * 50).springify()}>
                <TouchableOpacity onPress={() => router.push(`/(tabs)/edit/${tx.id}` as any)}>
                  <TransactionItem transaction={tx} />
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}
