import React, { createContext, useContext, useState, useEffect } from 'react';
import { Transaction, TransactionType } from '@/components/TransactionItem';
import { auth, db } from '@/config/firebase';
import { collection, doc, onSnapshot, query, orderBy, addDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { useAuth } from './AuthContext';

interface BudgetState {
  balance: number;
  monthlyBudget: number;
  currency: string;
  transactions: Transaction[];
  loading: boolean;
  addTransaction: (title: string, amount: number, type: TransactionType, category: string, date: string, note?: string, receiptUrl?: string) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>;
  updateBudget: (newBudget: number) => Promise<void>;
  updateCurrency: (newCurrency: string) => Promise<void>;
}

const BudgetContext = createContext<BudgetState | undefined>(undefined);

export function BudgetProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthlyBudget, setMonthlyBudget] = useState(0); // default
  const [currency, setCurrency] = useState('₱'); // default
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setTransactions([]);
      setMonthlyBudget(0);
      setCurrency('₱');
      setLoading(false);
      return;
    }

    const uid = user.uid;
    const q = query(collection(db, 'users', uid, 'transactions'), orderBy('date', 'desc'));

    const unsubscribeTx = onSnapshot(q, (snapshot) => {
      const txs: Transaction[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        txs.push({
          id: docSnap.id,
          title: data.title,
          amount: data.amount,
          type: data.type,
          category: data.category,
          date: data.date,
          note: data.note,
          receiptUrl: data.receiptUrl,
        });
      });
      setTransactions(txs);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching transactions:', error);
      setLoading(false);
    });

    const unsubscribeUser = onSnapshot(doc(db, 'users', uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.monthlyBudget) setMonthlyBudget(data.monthlyBudget);
        if (data.currency) setCurrency(data.currency);
      }
    });

    return () => {
      unsubscribeTx();
      unsubscribeUser();
    };
  }, [user]);

  const balance = transactions.reduce((acc, curr) => {
    return curr.type === 'income' ? acc + curr.amount : acc - curr.amount;
  }, 0);

  const addTransaction = async (title: string, amount: number, type: TransactionType, category: string, date: string, note?: string, receiptUrl?: string) => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    await addDoc(collection(db, 'users', uid, 'transactions'), {
      title,
      amount,
      type,
      category,
      date,
      note: note || '',
      receiptUrl: receiptUrl || null,
      createdAt: new Date().toISOString(),
    });
  };

  const deleteTransaction = async (id: string) => {
    if (!auth.currentUser) return;
    await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'transactions', id));
  };

  const updateTransaction = async (id: string, updates: Partial<Transaction>) => {
    if (!auth.currentUser) return;
    await updateDoc(doc(db, 'users', auth.currentUser.uid, 'transactions', id), updates);
  };

  const updateBudget = async (newBudget: number) => {
    if (!auth.currentUser) return;
    await updateDoc(doc(db, 'users', auth.currentUser.uid), { monthlyBudget: newBudget });
  };

  const updateCurrency = async (newCurrency: string) => {
    if (!auth.currentUser) return;
    await updateDoc(doc(db, 'users', auth.currentUser.uid), { currency: newCurrency });
  };

  return (
    <BudgetContext.Provider value={{ balance, monthlyBudget, currency, transactions, loading, addTransaction, deleteTransaction, updateTransaction, updateBudget, updateCurrency }}>
      {children}
    </BudgetContext.Provider>
  );
}

export function useBudget() {
  const context = useContext(BudgetContext);
  if (context === undefined) {
    throw new Error('useBudget must be used within a BudgetProvider');
  }
  return context;
}
