import { Card } from '@/components/Card';
import { Layout } from '@/constants/theme';
import { useBudget } from '@/context/BudgetContext';
import { useColors } from '@/context/ThemeContext';
import { formatCurrencyAmount } from '@/utils/format';
import { ArrowRight, Car, Coffee, Home, ShoppingBag } from 'lucide-react-native';
import React from 'react';
import { Dimensions, ScrollView, Text, TouchableOpacity, View, RefreshControl } from 'react-native';
import { LineChart, PieChart } from 'react-native-chart-kit';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Toast from 'react-native-toast-message';
import { useAuth } from '@/context/AuthContext';

export default function AnalyticsScreen() {
  const { transactions, currency } = useBudget();
  const { user } = useAuth();
  const colors = useColors();
  const [viewType, setViewType] = React.useState<'expense' | 'income'>('expense');
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  const filteredTransactions = transactions.filter(t => t.type === viewType);
  const totalAmount = filteredTransactions.reduce((acc, curr) => acc + curr.amount, 0);

  const categoryMap: { [key: string]: number } = {};
  filteredTransactions.forEach(tx => {
    categoryMap[tx.category] = (categoryMap[tx.category] || 0) + tx.amount;
  });

  const getIconForCategory = (cat: string) => {
    const c = cat.toLowerCase();
    if (c.includes('food') || c.includes('coffee') || c.includes('dining')) return Coffee;
    if (c.includes('house') || c.includes('rent')) return Home;
    if (c.includes('transport') || c.includes('car')) return Car;
    return ShoppingBag;
  };

  const palette = [colors.primary, '#a78bfa', colors.danger, '#9ca3af', '#fca5a5', '#60a5fa'];
  const getColorForIndex = (index: number) => palette[index % palette.length];

  const categories = Object.entries(categoryMap)
    .map(([name, amount], index) => ({
      name,
      amount,
      perc: totalAmount > 0 ? Math.round((amount / totalAmount) * 100) : 0,
      color: getColorForIndex(index),
      icon: getIconForCategory(name),
    }))
    .sort((a, b) => b.amount - a.amount);

  const today = new Date();
  
  // Daily Spending and Earning (Last 7 Days)
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const dailyChartData = {
    labels: last7Days.map(d => d.toLocaleDateString('en-US', { weekday: 'short' })),
    datasets: [
      {
        data: last7Days.map(date => {
          const dateString = date.toISOString().split('T')[0];
          return transactions.filter(tx => tx.type === viewType && tx.date.startsWith(dateString)).reduce((acc, curr) => acc + curr.amount, 0);
        }).map(v => v || 0)
      }
    ]
  };

  // Weekly Spending / Earning (Last 7 Days - restoring original algorithm)
  const weeklyData = last7Days.map((date, i) => {
    const dateString = date.toISOString().split('T')[0];
    const dayTx = transactions.filter(tx => tx.type === viewType && tx.date.startsWith(dateString));
    const dayTotal = dayTx.reduce((acc, curr) => acc + curr.amount, 0);
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
    return { day: dayName, total: dayTotal };
  });

  const weeklySpendingData = {
    labels: weeklyData.map(d => d.day),
    datasets: [{ data: weeklyData.map(d => d.total) }]
  };

  const screenWidth = Dimensions.get('window').width;
  const lineColor = viewType === 'income' ? colors.primary : colors.danger;

  // --- PDF Export Logic ---
  const downloadReport = async () => {
    const totalInc = transactions.filter(t => t.type === 'income').reduce((a, b) => a + b.amount, 0);
    const totalExp = transactions.filter(t => t.type === 'expense').reduce((a, b) => a + b.amount, 0);
    
    const now = new Date();
    const todayString = now.toISOString().split('T')[0];
    const dailyInc = transactions.filter(t => t.type === 'income' && t.date.startsWith(todayString)).reduce((a, b) => a + b.amount, 0);
    const dailyExp = transactions.filter(t => t.type === 'expense' && t.date.startsWith(todayString)).reduce((a, b) => a + b.amount, 0);

    const dayOfWeek = now.getDay();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    weekStart.setHours(0,0,0,0);
    const weeklyInc = transactions.filter(t => t.type === 'income' && new Date(t.date) >= weekStart).reduce((a, b) => a + b.amount, 0);
    const weeklyExp = transactions.filter(t => t.type === 'expense' && new Date(t.date) >= weekStart).reduce((a, b) => a + b.amount, 0);

    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();
    const monthlyInc = transactions.filter(t => t.type === 'income' && new Date(t.date).getMonth() === thisMonth && new Date(t.date).getFullYear() === thisYear).reduce((a, b) => a + b.amount, 0);
    const monthlyExp = transactions.filter(t => t.type === 'expense' && new Date(t.date).getMonth() === thisMonth && new Date(t.date).getFullYear() === thisYear).reduce((a, b) => a + b.amount, 0);
    
    const html = `
      <html>
        <head>
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #333; }
            .header { display: flex; align-items: center; margin-bottom: 5px; }
            h1 { color: #10b981; font-size: 48px; margin: 0; }
            .subtitle { color: #666; font-size: 18px; margin-bottom: 40px; }
            .stats { display: flex; gap: 20px; margin-bottom: 20px; }
            .stat-box { background: #f3f4f6; padding: 20px; border-radius: 12px; flex: 1; }
            .stat-label { font-size: 14px; color: #6b7280; text-transform: uppercase; letter-spacing: 1px; }
            .stat-value { font-size: 28px; font-weight: bold; color: #111; margin-top: 8px; }
            
            .grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-bottom: 40px; }
            .grid-item { background: #fff; border: 1px solid #e5e7eb; padding: 16px; border-radius: 8px; }
            .grid-title { font-weight: bold; margin-bottom: 12px; font-size: 16px; border-bottom: 1px solid #f3f4f6; padding-bottom: 8px; }
            .grid-row { display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 14px; }
            
            h2 { border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { text-align: left; padding: 12px; border-bottom: 1px solid #e5e7eb; }
            th { background: #f9fafb; font-weight: 600; color: #4b5563; }
            .income { color: #10b981; }
            .expense { color: #ef4444; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Budgify</h1>
            <div style="margin-left: auto; text-align: right;">
              <div style="font-weight: bold; font-size: 16px; color: #111;">${user?.displayName || 'User'}</div>
              <div style="color: #6b7280; font-size: 14px;">${user?.email || ''}</div>
            </div>
          </div>
          <div class="subtitle">Detailed Financial Statistics Report</div>
          
          <div class="stats">
            <div class="stat-box">
              <div class="stat-label">Overall Income</div>
              <div class="stat-value income">${currency}${totalInc.toLocaleString('en-US', {minimumFractionDigits: 2})}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Overall Expenses</div>
              <div class="stat-value expense">${currency}${totalExp.toLocaleString('en-US', {minimumFractionDigits: 2})}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Net Balance</div>
              <div class="stat-value" style="color: ${totalInc - totalExp >= 0 ? '#10b981' : '#ef4444'}">
                ${currency}${(totalInc - totalExp).toLocaleString('en-US', {minimumFractionDigits: 2})}
              </div>
            </div>
          </div>

          <h2>Period Analytics</h2>
          <div class="grid">
            <div class="grid-item">
              <div class="grid-title">Today</div>
              <div class="grid-row"><span>Earning:</span> <span class="income">${currency}${dailyInc.toLocaleString('en-US')}</span></div>
              <div class="grid-row"><span>Spending:</span> <span class="expense">${currency}${dailyExp.toLocaleString('en-US')}</span></div>
            </div>
            <div class="grid-item">
              <div class="grid-title">This Week</div>
              <div class="grid-row"><span>Earning:</span> <span class="income">${currency}${weeklyInc.toLocaleString('en-US')}</span></div>
              <div class="grid-row"><span>Spending:</span> <span class="expense">${currency}${weeklyExp.toLocaleString('en-US')}</span></div>
            </div>
            <div class="grid-item">
              <div class="grid-title">This Month</div>
              <div class="grid-row"><span>Earning:</span> <span class="income">${currency}${monthlyInc.toLocaleString('en-US')}</span></div>
              <div class="grid-row"><span>Spending:</span> <span class="expense">${currency}${monthlyExp.toLocaleString('en-US')}</span></div>
            </div>
          </div>
          
          <h2>Recent Transactions</h2>
          <table>
            <tr>
              <th>Date</th>
              <th>Title</th>
              <th>Category</th>
              <th>Amount</th>
            </tr>
            ${transactions.slice(0, 100).map(tx => `
              <tr>
                <td>${new Date(tx.date).toLocaleDateString()}</td>
                <td>${tx.title}</td>
                <td>${tx.category}</td>
                <td class="${tx.type}">
                  ${tx.type === 'income' ? '+' : '-'}${currency}${tx.amount.toLocaleString('en-US', {minimumFractionDigits: 2})}
                </td>
              </tr>
            `).join('')}
          </table>
        </body>
      </html>
    `;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { dialogTitle: 'Download Budgify Report' });
    } catch (error) {
      console.error('Failed to generate PDF', error);
      Toast.show({ type: 'error', text1: 'Error', text2: 'Could not generate PDF report.' });
    }
  };

  // --- Last month vs this month comparison ---
  const thisMonth = today.getMonth();
  const thisYear = today.getFullYear();
  const lastMonth = thisMonth === 0 ? 11 : thisMonth - 1;
  const lastMonthYear = thisMonth === 0 ? thisYear - 1 : thisYear;

  const thisMonthTotal = transactions
    .filter(t => t.type === viewType)
    .filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    })
    .reduce((acc, curr) => acc + curr.amount, 0);

  const lastMonthTotal = transactions
    .filter(t => t.type === viewType)
    .filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === lastMonth && d.getFullYear() === lastMonthYear;
    })
    .reduce((acc, curr) => acc + curr.amount, 0);

  const monthDiff = lastMonthTotal === 0
    ? null
    : Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100);

  const badgeLabel = monthDiff === null
    ? 'No data last month'
    : `${monthDiff >= 0 ? '↑' : '↓'} ${Math.abs(monthDiff)}% vs Last Month`;
  const badgeColor = monthDiff === null
    ? colors.textMuted
    : viewType === 'income'
      ? (monthDiff >= 0 ? colors.primary : colors.danger)
      : (monthDiff <= 0 ? colors.primary : colors.danger);
  const badgeBg = monthDiff === null
    ? 'rgba(156,163,175,0.1)'
    : viewType === 'income'
      ? (monthDiff >= 0 ? 'rgba(74,222,128,0.1)' : 'rgba(248,113,113,0.1)')
      : (monthDiff <= 0 ? 'rgba(74,222,128,0.1)' : 'rgba(248,113,113,0.1)');

  // Pie data — name includes ₱ amount so it shows in legend
  const pieData = categories.map(cat => ({
    name: `₱${cat.amount.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} ${cat.name}`,
    amount: cat.amount,
    color: cat.color,
    legendFontColor: colors.textMuted,
    legendFontSize: 11,
  }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: 60 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Layout.padding, marginBottom: 16 }}>
        <View style={{ width: 40 }} />
        <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text }}>Analytics</Text>
        <TouchableOpacity style={{ width: 40, alignItems: 'flex-end' }}>
          <Text style={{ color: colors.text, fontSize: 24, paddingBottom: 8 }}>...</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={{ paddingHorizontal: Layout.padding }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >

        {/* Toggle */}
        <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: Layout.borderRadius, padding: 4, marginBottom: 24, borderWidth: 1, borderColor: colors.border }}>
          <TouchableOpacity
            style={[{ flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: Layout.borderRadius - 4 }, viewType === 'income' && { backgroundColor: colors.primary }]}
            onPress={() => setViewType('income')}
          >
            <Text style={{ fontSize: 14, fontWeight: '600', color: viewType === 'income' ? '#000' : colors.textMuted }}>Income</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[{ flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: Layout.borderRadius - 4 }, viewType === 'expense' && { backgroundColor: colors.danger }]}
            onPress={() => setViewType('expense')}
          >
            <Text style={{ fontSize: 14, fontWeight: '600', color: viewType === 'expense' ? '#fff' : colors.textMuted }}>Expense</Text>
          </TouchableOpacity>
        </View>

        {/* Total */}
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 8 }}>
            Total {viewType === 'income' ? 'Earned' : 'Spent'} This Month
          </Text>
          <Text style={{ fontSize: 40, fontWeight: 'bold', color: colors.text, letterSpacing: -1, marginBottom: 12 }} adjustsFontSizeToFit numberOfLines={1}>
            {formatCurrencyAmount(totalAmount, currency)}
          </Text>
          <View style={{ backgroundColor: badgeBg, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 }}>
            <Text style={{ color: badgeColor, fontSize: 12, fontWeight: '600' }}>{badgeLabel}</Text>
          </View>
        </View>

        {/* Pie Chart */}
        <Card style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>
            {viewType === 'income' ? 'Earning Breakdown' : 'Spending Breakdown'}
          </Text>
          <View style={{ alignItems: 'center' }}>
            {categories.length > 0 ? (
              <PieChart
                data={pieData}
                width={screenWidth - Layout.padding * 4}
                height={200}
                chartConfig={{ color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})` }}
                accessor="amount"
                backgroundColor="transparent"
                paddingLeft="15"
                center={[10, 0]}
              />
            ) : (
              <Text style={{ color: colors.textMuted, paddingVertical: 40 }}>No data available</Text>
            )}
          </View>
        </Card>

        {/* Line Chart — Daily Spending and Earning */}
        <Card style={{ marginBottom: 24, overflow: 'hidden' }}>
          <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>
            {viewType === 'income' ? 'Daily Earning' : 'Daily Spending'}
          </Text>
          <View style={{ alignItems: 'center' }}>
            <LineChart
              data={dailyChartData}
              width={screenWidth - Layout.padding * 4}
              height={220}
              yAxisLabel="₱"
              chartConfig={{
                backgroundColor: colors.surface,
                backgroundGradientFrom: colors.surface,
                backgroundGradientTo: colors.surface,
                decimalPlaces: 0,
                color: (opacity = 1) => `${lineColor}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`,
                labelColor: () => colors.textMuted,
                style: { borderRadius: 16 },
                propsForDots: { r: '4', strokeWidth: '2', stroke: colors.background }
              }}
              bezier
              style={{ borderRadius: 16 }}
            />
          </View>
        </Card>

        {/* Line Chart — Weekly Spending */}
        <Card style={{ marginBottom: 32, overflow: 'hidden' }}>
          <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>
            {viewType === 'income' ? 'Weekly Earning' : 'Weekly Spending'}
          </Text>
          <View style={{ alignItems: 'center' }}>
            <LineChart
              data={weeklySpendingData}
              width={screenWidth - Layout.padding * 4}
              height={220}
              yAxisLabel="₱"
              chartConfig={{
                backgroundColor: colors.surface,
                backgroundGradientFrom: colors.surface,
                backgroundGradientTo: colors.surface,
                decimalPlaces: 0,
                color: (opacity = 1) => `${lineColor}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`,
                labelColor: () => colors.textMuted,
                style: { borderRadius: 16 },
                propsForDots: { r: '4', strokeWidth: '2', stroke: colors.background }
              }}
              bezier
              style={{ borderRadius: 16 }}
            />
          </View>
        </Card>

        {/* Category Breakdown */}
        <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>Categories</Text>

        {categories.map((cat, index) => {
          const Icon = cat.icon;
          return (
            <Card key={index} style={{ flexDirection: 'row', alignItems: 'center', padding: 16, marginBottom: 12 }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
                <Icon size={20} color={cat.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 4 }}>{cat.name}</Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>{cat.perc}% of total</Text>
              </View>
              <Text style={{ fontSize: 16, color: viewType === 'income' ? colors.primary : colors.textMuted }} adjustsFontSizeToFit numberOfLines={1}>
                {viewType === 'income' ? '+' : '-'}{formatCurrencyAmount(cat.amount, currency)}
              </Text>
            </Card>
          );
        })}

        <TouchableOpacity 
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, backgroundColor: colors.primary, borderRadius: Layout.borderRadius, gap: 8 }}
          onPress={downloadReport}
        >
          <Text style={{ color: '#000', fontSize: 16, fontWeight: 'bold' }}>Download Detailed Report (PDF)</Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}
