'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { EmpresaSession, Rol, Usuario } from '@/types/api';
import { api } from './api';

interface AuthContextType {
  user: Usuario | null;
  empresa: EmpresaSession | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string, nit?: string) => Promise<void>;
  logout: () => void;
  hasRole: (...roles: Rol[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [empresa, setEmpresa] = useState<EmpresaSession | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('cultura_token');
      const storedUser = localStorage.getItem('cultura_user');
      const storedEmpresa = localStorage.getItem('cultura_empresa');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser) as Usuario);
        if (storedEmpresa) {
          setEmpresa(JSON.parse(storedEmpresa) as EmpresaSession);
        }
      }
    } catch (e) {
      console.error('Error restaurando sesión:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string, nit?: string) => {
    const data = await api.post<{
      usuario: Usuario;
      empresa?: EmpresaSession | null;
      tokens: { accessToken: string; refreshToken: string };
    }>('/auth/login', {
      email,
      password,
      ...(nit && nit.trim() ? { nit: nit.trim() } : {}),
    });

    const accessToken = data.tokens.accessToken;
    const userData = data.usuario;
    const empresaData = data.empresa ?? null;

    localStorage.setItem('cultura_token', accessToken);
    localStorage.setItem('cultura_user', JSON.stringify(userData));
    if (empresaData) {
      localStorage.setItem('cultura_empresa', JSON.stringify(empresaData));
    } else {
      localStorage.removeItem('cultura_empresa');
    }
    Cookies.set('cultura_token', accessToken, { expires: 1 });

    setToken(accessToken);
    setUser(userData);
    setEmpresa(empresaData);

    router.push('/dashboard');
  };

  const logout = () => {
    localStorage.removeItem('cultura_token');
    localStorage.removeItem('cultura_user');
    localStorage.removeItem('cultura_empresa');
    Cookies.remove('cultura_token');

    setToken(null);
    setUser(null);
    setEmpresa(null);

    router.push('/login');
  };

  const hasRole = (...roles: Rol[]): boolean => {
    if (!user) return false;
    return roles.includes(user.rol);
  };

  return (
    <AuthContext.Provider value={{ user, empresa, token, isLoading, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
}
