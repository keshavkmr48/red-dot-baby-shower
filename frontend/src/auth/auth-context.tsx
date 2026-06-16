import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const TOKEN_KEY = 'lc_auth_token';

type AuthState = {
  token: string | null;
  isAdmin: boolean;
  isLoading: boolean;
  signIn: (token: string, isAdmin: boolean) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const t = await AsyncStorage.getItem(TOKEN_KEY);
        if (t) {
          setToken(t);
          setIsAdmin(true); // passcode users are admin in this app
        }
      } catch {}
      setIsLoading(false);
    })();
  }, []);

  const signIn = useCallback(async (newToken: string, admin: boolean) => {
    await AsyncStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setIsAdmin(admin);
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setIsAdmin(false);
  }, []);

  const value = useMemo(
    () => ({ token, isAdmin, isLoading, signIn, signOut }),
    [token, isAdmin, isLoading, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
