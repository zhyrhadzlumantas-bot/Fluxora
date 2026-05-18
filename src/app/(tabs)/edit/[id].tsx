import React, { useState } from 'react';
import { Text, View, TextInput, TouchableOpacity, ScrollView, Platform, KeyboardAvoidingView } from 'react-native';
import Toast from 'react-native-toast-message';
import { Layout } from '@/constants/theme';
import { useBudget } from '@/context/BudgetContext';
import { Button } from '@/components/Button';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { X, Calendar as CalendarIcon, Trash2 } from 'lucide-react-native';
import { useColors } from '@/context/ThemeContext';
import { useEffect } from 'react';

const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Gifts', 'Other'];
const EXPENSE_CATEGORIES = ['Food & Dining', 'Housing', 'Transport', 'Shopping', 'Entertainment', 'Health', 'Other'];

export default function EditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transactions, updateTransaction, deleteTransaction, currency } = useBudget();
  const colors = useColors();

  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const amountFontSize = amount.length > 10 ? 24 : amount.length > 7 ? 32 : amount.length > 5 ? 40 : 48;

  useEffect(() => {
    const tx = transactions.find(t => t.id === id);
    if (tx) {
      setType(tx.type);
      setAmount(tx.amount.toString());
      if (INCOME_CATEGORIES.includes(tx.category) || EXPENSE_CATEGORIES.includes(tx.category)) {
        setCategory(tx.category);
        setCustomCategory('');
      } else {
        setCategory('Other');
        setCustomCategory(tx.category);
      }
      setDate(new Date(tx.date).toLocaleDateString());
      setNote(tx.note || '');
    }
  }, [id, transactions]);

  const handleSave = async () => {
    if (!amount || !category) {
      Toast.show({ type: 'error', text1: 'Validation Error', text2: 'Please enter amount and category' });
      return;
    }
    const finalCategory = category === 'Other' && customCategory.trim() !== ''
      ? customCategory.trim()
      : category;
    setLoading(true);
    try {
      await updateTransaction(id, { title: finalCategory, amount: parseFloat(amount), type, category: finalCategory, note });
      router.back();
    } catch (error) {
      console.error(error);
      Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to update transaction' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteTransaction(id as string);
      Toast.show({ type: 'success', text1: 'Success', text2: 'Transaction deleted' });
      router.back();
    } catch (e) { 
      Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to delete transaction' }); 
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background, paddingTop: 60 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Layout.padding, marginBottom: 24 }}>
        <TouchableOpacity style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center' }} onPress={() => router.back()}>
          <X size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.text }}>Edit Transaction</Text>
        <TouchableOpacity style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center' }} onPress={handleDelete}>
          <Trash2 size={24} color={colors.danger} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: Layout.padding, paddingBottom: 40 }}>
        {/* Toggle */}
        <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: Layout.borderRadius, padding: 4, marginBottom: 32, borderWidth: 1, borderColor: colors.border }}>
          <TouchableOpacity
            style={[{ flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: Layout.borderRadius - 4 }, type === 'income' && { backgroundColor: colors.primary }]}
            onPress={() => { setType('income'); if (!INCOME_CATEGORIES.includes(category)) setCategory(INCOME_CATEGORIES[0]); }}
          >
            <Text style={{ fontSize: 14, fontWeight: '600', color: type === 'income' ? '#000' : colors.textMuted }}>Income</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[{ flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: Layout.borderRadius - 4 }, type === 'expense' && { backgroundColor: colors.danger }]}
            onPress={() => { setType('expense'); if (!EXPENSE_CATEGORIES.includes(category)) setCategory(EXPENSE_CATEGORIES[0]); }}
          >
            <Text style={{ fontSize: 14, fontWeight: '600', color: type === 'expense' ? '#fff' : colors.textMuted }}>Expense</Text>
          </TouchableOpacity>
        </View>

        {/* Amount */}
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 8 }}>Amount</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
            <Text style={{ fontSize: amountFontSize, fontWeight: 'bold', color: colors.text, marginRight: 4 }}>{currency || '₱'}</Text>
            <TextInput
              style={{ fontSize: amountFontSize, fontWeight: 'bold', color: colors.text, flexShrink: 1, maxWidth: '80%' }}
              placeholder="0.00" placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad" value={amount} onChangeText={setAmount}
            />
          </View>
        </View>

        {/* Category */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 8 }}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {(type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(cat => (
              <TouchableOpacity
                key={cat}
                style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: category === cat ? colors.primary : colors.surface, borderWidth: 1, borderColor: category === cat ? colors.primary : colors.border }}
                onPress={() => setCategory(cat)}
              >
                <Text style={{ color: category === cat ? '#000' : colors.textMuted, fontSize: 14, fontWeight: '500' }}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {category === 'Other' && (
            <View style={{ marginTop: 12, padding: 12, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: Layout.borderRadius }}>
              <TextInput
                style={{ color: colors.text, fontSize: 16 }}
                placeholder={type === 'income' ? 'How did you earn this?' : 'What did you spend on?'}
                placeholderTextColor={colors.textMuted} value={customCategory} onChangeText={setCustomCategory}
              />
            </View>
          )}
        </View>

        {/* Date */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 8 }}>Date</Text>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: Layout.borderRadius, height: 50, paddingHorizontal: 16 }}>
            <Text style={{ fontSize: 16, color: colors.text }}>{date}</Text>
            <CalendarIcon size={20} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Notes */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 8 }}>Notes (Optional)</Text>
          <View style={{ backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: Layout.borderRadius, padding: 16 }}>
            <TextInput
              style={{ color: colors.text, fontSize: 16, height: 100, textAlignVertical: 'top' }}
              placeholder="Add a description..." placeholderTextColor={colors.textMuted}
              multiline numberOfLines={4} value={note} onChangeText={setNote}
            />
          </View>
        </View>
      </ScrollView>

      <View style={{ padding: Layout.padding, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: Platform.OS === 'ios' ? 20 : Layout.padding, marginBottom: Platform.OS === 'ios' ? 88 : 70 }}>
        <Button title="Save Changes" onPress={handleSave} loading={loading} style={{ width: '100%' }} variant="primary" />
      </View>
    </KeyboardAvoidingView>
  );
}
