// web/src/stores/authStore.ts
import { create } from 'zustand';
import api from '../api/client';

interface User {
  id: number;
  email: string;
  name: string;
  role: 'user' | 'admin' | 'global_admin';
  tenantId: number;
}

interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  isLoading: boolean;
  setAuth: (token: string) => void;
  setUser: (user: User) => void;
  logout: () => void;
  checkAuth: () => Promise<boolean>;
  refreshUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  isAuthenticated: false,
  user: null,
  isLoading: true,
  
  setAuth: (token) => {
    localStorage.setItem('token', token);
    set({ isAuthenticated: true });
  },
  
  setUser: (user) => set({ user }),
  
  logout: () => {
    localStorage.removeItem('token');
    set({ isAuthenticated: false, user: null });
    window.location.href = '/login';
  },
  
  checkAuth: async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      set({ isLoading: false });
      return false;
    }
    
    try {
      const res = await api.get('/auth/me');
      set({ 
        isAuthenticated: true, 
        user: res.data,
        isLoading: false 
      });
      return true;
    } catch {
      localStorage.removeItem('token');
      set({ isAuthenticated: false, user: null, isLoading: false });
      return false;
    }
  },
  
  refreshUser: async () => { 
    try {
      const res = await api.get('/auth/me');
      set({ user: res.data });
    } catch (err) {
      console.error('Failed to refresh user:', err);
      throw err;
    }
  },
}));