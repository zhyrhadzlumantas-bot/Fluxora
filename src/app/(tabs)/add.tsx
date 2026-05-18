import React, { useState } from 'react';
import { Dimensions, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View, ActivityIndicator } from 'react-native';
import Toast from 'react-native-toast-message';
import { Layout } from '@/constants/theme';
import { useBudget } from '@/context/BudgetContext';
import { Button } from '@/components/Button';
import { useRouter } from 'expo-router';
import { X, Calendar as CalendarIcon, Camera, Image as ImageIcon } from 'lucide-react-native';
import { useColors } from '@/context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'react-native';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, auth } from '@/config/firebase';

const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Gifts', 'Other'];
const EXPENSE_CATEGORIES = ['Food & Dining', 'Housing', 'Transport', 'Shopping', 'Entertainment', 'Health', 'Other'];

export default function AddScreen() {
  const router = useRouter();
  const { addTransaction, currency } = useBudget();
  const colors = useColors();
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [date, setDate] = useState(new Date().toLocaleDateString());
  const [note, setNote] = useState('');
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const amountFontSize = amount.length > 10 ? 24 : amount.length > 7 ? 32 : amount.length > 5 ? 40 : 48;

  const analyzeReceipt = async (base64Image: string) => {
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('base64Image', `data:image/jpeg;base64,${base64Image}`);
      formData.append('language', 'eng');
      formData.append('isOverlayRequired', 'false');

      const response = await fetch('https://api.ocr.space/parse/image', {
        method: 'POST',
        headers: {
          'apikey': 'helloworld',
        },
        body: formData,
      });

      const result = await response.json();
      if (result.ParsedResults && result.ParsedResults.length > 0) {
        const text = result.ParsedResults[0].ParsedText;
        const lines = text.split(/\r?\n/);
        let extractedAmount: number | null = null;
        let maxDecimalAmount = 0;

        // Pass 1: Look for explicit "total", "amount", or "due" lines
        for (const line of lines) {
          const lower = line.toLowerCase();
          if (lower.includes('total') || lower.includes('amount') || lower.includes('due') || lower.includes('php') || lower.includes('₱')) {
            const matches = line.match(/[\d,]+(?:\.\d{1,2})?/g);
            if (matches) {
              for (const m of matches) {
                const val = parseFloat(m.replace(/,/g, ''));
                if (!isNaN(val) && val > 0 && val < 500000) {
                  if (extractedAmount === null || val > extractedAmount) {
                    extractedAmount = val;
                  }
                }
              }
            }
          }
          
          // Also track the maximum decimal number found anywhere
          const decMatches = line.match(/[\d,]+\.\d{2}\b/g);
          if (decMatches) {
            for (const m of decMatches) {
               const val = parseFloat(m.replace(/,/g, ''));
               if (!isNaN(val) && val > maxDecimalAmount && val < 500000) {
                 maxDecimalAmount = val;
               }
            }
          }
        }

        // Fallback to the largest decimal number found
        if (extractedAmount === null && maxDecimalAmount > 0) {
           extractedAmount = maxDecimalAmount;
        }

        // Extreme fallback: any valid number
        if (extractedAmount === null) {
           const allNumbers = text.match(/[\d,]+(?:\.\d{1,2})?/g);
           if (allNumbers) {
             const parsed = allNumbers.map((a: string) => parseFloat(a.replace(/,/g, ''))).filter((a: number) => !isNaN(a) && a > 0 && a < 100000);
             if (parsed.length > 0) {
               extractedAmount = Math.max(...parsed);
             }
           }
        }

        if (extractedAmount !== null && extractedAmount > 0) {
          setAmount(extractedAmount.toString());
          Toast.show({ type: 'success', text1: 'Scanned Document!', text2: `Detected Total: ${currency}${extractedAmount}` });
        } else {
          Toast.show({ type: 'error', text1: 'Error', text2: 'Could not find a valid total amount in the receipt.' });
        }
      } else {
        Toast.show({ type: 'error', text1: 'Error', text2: 'Could not read text from the receipt.' });
      }
    } catch (error) {
      console.error('OCR Error:', error);
      Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to scan receipt.' });
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.1, // Highly compress to ensure it fits in Firestore's 1MB limit
      base64: true,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0].base64) {
      setReceiptUri(`data:image/jpeg;base64,${result.assets[0].base64}`);
      await analyzeReceipt(result.assets[0].base64);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Toast.show({ type: 'error', text1: 'Permission Denied', text2: 'Sorry, we need camera permissions to make this work!' });
      return;
    }
    let result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.1, // Highly compress to ensure it fits in Firestore's 1MB limit
      base64: true,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0].base64) {
      setReceiptUri(`data:image/jpeg;base64,${result.assets[0].base64}`);
      await analyzeReceipt(result.assets[0].base64);
    }
  };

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
      await addTransaction(finalCategory, parseFloat(amount), type, finalCategory, new Date().toISOString(), note, receiptUri || undefined);
      Toast.show({ type: 'success', text1: 'Success', text2: 'Transaction added!' });
      setAmount('');
      setNote('');
      setReceiptUri(null);
      setCustomCategory('');
      router.back();
    } catch (error) {
      console.error(error);
      Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to save transaction' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background, paddingTop: 60 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Layout.padding, marginBottom: 24 }}>
        <TouchableOpacity style={{ width: 40, height: 40, justifyContent: 'center' }} onPress={() => router.back()}>
          <X size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.text }}>Add Transaction</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: Layout.padding, paddingBottom: 40 }}>

        {/* Toggle */}
        <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: Layout.borderRadius, padding: 4, marginBottom: 32, borderWidth: 1, borderColor: colors.border }}>
          <TouchableOpacity
            style={[{ flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: Layout.borderRadius - 4 }, type === 'income' && { backgroundColor: colors.primary }]}
            onPress={() => { setType('income'); setCategory(INCOME_CATEGORIES[0]); setAmount(''); setNote(''); setReceiptUri(null); setCustomCategory(''); }}
          >
            <Text style={{ fontSize: 14, fontWeight: '600', color: type === 'income' ? '#000' : colors.textMuted }}>Income</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[{ flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: Layout.borderRadius - 4 }, type === 'expense' && { backgroundColor: colors.danger }]}
            onPress={() => { setType('expense'); setCategory(EXPENSE_CATEGORIES[0]); setAmount(''); setNote(''); setReceiptUri(null); setCustomCategory(''); }}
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
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
              autoFocus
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
                placeholderTextColor={colors.textMuted}
                value={customCategory}
                onChangeText={setCustomCategory}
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
              placeholder="Add a description..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={4}
              value={note}
              onChangeText={setNote}
            />
          </View>
        </View>

        {/* Receipt Photo */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 8 }}>Receipt Photo (Optional)</Text>
          {receiptUri ? (
            <View style={{ position: 'relative', width: 120, height: 160, borderRadius: Layout.borderRadius, overflow: 'hidden' }}>
              <Image source={{ uri: receiptUri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              <TouchableOpacity
                style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 12, padding: 4 }}
                onPress={() => setReceiptUri(null)}
              >
                <X size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: Layout.borderRadius, padding: 12, gap: 8 }}
                onPress={takePhoto}
              >
                <Camera size={20} color={colors.textMuted} />
                <Text style={{ color: colors.text, fontWeight: '500' }}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: Layout.borderRadius, padding: 12, gap: 8 }}
                onPress={pickImage}
              >
                <ImageIcon size={20} color={colors.textMuted} />
                <Text style={{ color: colors.text, fontWeight: '500' }}>Gallery</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={{ padding: Layout.padding, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: Platform.OS === 'ios' ? 20 : Layout.padding, marginBottom: Platform.OS === 'ios' ? 88 : 70 }}>
        <Button title="Add transaction" onPress={handleSave} loading={loading} style={{ width: '100%' }} variant="primary" />
      </View>
    </KeyboardAvoidingView>
  );
}
