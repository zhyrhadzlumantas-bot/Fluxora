import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Layout } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useBudget } from '@/context/BudgetContext';
import { useColors, useThemeContext } from '@/context/ThemeContext';
import { useRouter } from 'expo-router';
import { Check, ChevronRight, DollarSign, Edit3, LogOut, Moon, Settings as SettingsIcon, Shield, User } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { auth } from '@/config/firebase';
import { updatePassword } from 'firebase/auth';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, updateUserName } = useAuth();
  const { monthlyBudget, updateBudget, currency, updateCurrency } = useBudget();
  const { isDark, toggleTheme } = useThemeContext();
  const colors = useColors();

  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(user?.displayName || '');
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [newBudget, setNewBudget] = useState(monthlyBudget.toString());
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  const handleLogout = async () => { await logout(); };

  const saveName = async () => {
    if (newName && newName !== user?.displayName) await updateUserName(newName);
    setIsEditingName(false);
  };

  const saveBudget = async () => {
    const b = parseFloat(newBudget);
    if (!isNaN(b) && b > 0) await updateBudget(b);
    setIsEditingBudget(false);
  };

  const toggleCurrency = async () => {
    await updateCurrency(currency === '₱' ? '$' : '₱');
  };

  const handleChangePassword = async () => {
    if (!auth.currentUser) return;
    if (newPassword.length < 6) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Password must be at least 6 characters.' });
      return;
    }
    try {
      await updatePassword(auth.currentUser, newPassword);
      Toast.show({ type: 'success', text1: 'Success', text2: 'Password updated successfully.' });
      setIsChangingPassword(false);
      setNewPassword('');
    } catch (error: any) {
      if (error.code === 'auth/requires-recent-login') {
        Toast.show({ type: 'error', text1: 'Re-authentication Required', text2: 'Please log out and log back in to change your password.' });
      } else {
        Toast.show({ type: 'error', text1: 'Error', text2: error.message });
      }
    }
  };

  const row = { flexDirection: 'row' as const, alignItems: 'center' as const, padding: 16 };
  const iconWrapper = { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.background, justifyContent: 'center' as const, alignItems: 'center' as const, marginRight: 16 };
  const divider = { height: 1, backgroundColor: colors.border, marginLeft: 64 };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: 60 }}>
      <View style={{ paddingHorizontal: Layout.padding, marginBottom: 24 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: colors.text }}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: Layout.padding }}>

        {/* Profile Card */}
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, marginBottom: 32 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
              <User size={32} color={colors.surface} />
            </View>
            <View>
              {isEditingName ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <TextInput
                    style={{ fontSize: 20, fontWeight: 'bold', color: colors.text, borderBottomWidth: 1, borderColor: colors.border, padding: 0, marginBottom: 4 }}
                    value={newName}
                    onChangeText={setNewName}
                    autoFocus
                  />
                  <TouchableOpacity onPress={saveName} style={{ marginLeft: 8 }}>
                    <Check size={16} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.text, marginBottom: 4 }}>{user?.displayName || 'User'}</Text>
              )}
              <Text style={{ fontSize: 14, color: colors.textMuted }}>{user?.email}</Text>
            </View>
          </View>
          {!isEditingName && (
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: colors.border, gap: 4 }}
              onPress={() => setIsEditingName(true)}
            >
              <Edit3 size={16} color={colors.text} />
              <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>Edit</Text>
            </TouchableOpacity>
          )}
        </Card>

        {/* Preferences */}
        <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 12, marginLeft: 4 }}>Preferences</Text>
        <Card style={{ padding: 0, marginBottom: 32 }}>
          {/* Dark Mode */}
          <View style={row}>
            <View style={iconWrapper}><Moon size={20} color={colors.textMuted} /></View>
            <Text style={{ flex: 1, fontSize: 16, color: colors.text }}>Dark Mode</Text>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#ffffff"
            />
          </View>
          <View style={divider} />



          {/* Currency */}
          <TouchableOpacity style={row} onPress={toggleCurrency}>
            <View style={iconWrapper}><SettingsIcon size={20} color={colors.textMuted} /></View>
            <Text style={{ flex: 1, fontSize: 16, color: colors.text }}>Currency</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ color: colors.textMuted, fontSize: 16 }}>{currency === '₱' ? 'PHP (₱)' : 'USD ($)'}</Text>
              <ChevronRight size={20} color={colors.textMuted} />
            </View>
          </TouchableOpacity>
        </Card>

        {/* Security */}
        <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 12, marginLeft: 4 }}>Security</Text>
        <Card style={{ padding: 0, marginBottom: 32 }}>
          {isChangingPassword ? (
            <View style={{ padding: 16 }}>
              <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 8 }}>New Password</Text>
              <TextInput
                style={{ backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: Layout.borderRadius, padding: 12, color: colors.text, marginBottom: 12 }}
                placeholder="At least 6 characters"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                value={newPassword}
                onChangeText={setNewPassword}
              />
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}>
                <TouchableOpacity onPress={() => setIsChangingPassword(false)}>
                  <Text style={{ color: colors.textMuted, paddingVertical: 8 }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleChangePassword}>
                  <Text style={{ color: colors.primary, fontWeight: 'bold', paddingVertical: 8 }}>Save Password</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity style={row} onPress={() => setIsChangingPassword(true)}>
              <View style={iconWrapper}><Shield size={20} color={colors.textMuted} /></View>
              <Text style={{ flex: 1, fontSize: 16, color: colors.text }}>Change Password</Text>
              <ChevronRight size={20} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </Card>

        {/* Sign Out */}
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, backgroundColor: 'rgba(248, 113, 113, 0.1)', borderRadius: Layout.borderRadius, gap: 8, marginBottom: 32 }}
          onPress={handleLogout}
        >
          <LogOut size={20} color={colors.danger} />
          <Text style={{ color: colors.danger, fontSize: 16, fontWeight: '600' }}>Sign Out</Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}
