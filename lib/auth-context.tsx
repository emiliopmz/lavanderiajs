"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { Usuario, Rol } from "@/types";

interface AuthState {
  usuario: Usuario | null;
  saldo: number;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  loginEmpleado: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshSaldo: () => Promise<void>;
  setSaldo: (s: number) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [saldo, setSaldo] = useState(0);
  const [loading, setLoading] = useState(true);

  /* Rehydrate from sessionStorage on mount */
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("sw_session");
      if (raw) {
        const parsed = JSON.parse(raw);
        setUsuario(parsed.usuario);
        setSaldo(parsed.saldo ?? 0);
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  const persist = (u: Usuario, s: number) => {
    sessionStorage.setItem("sw_session", JSON.stringify({ usuario: u, saldo: s }));
  };

  const login = async (email: string, password: string) => {
    const res = await fetch("/api/sesiones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Credenciales incorrectas");
    }
    const data = await res.json();
    setUsuario(data.usuario);
    setSaldo(data.saldo ?? 0);
    persist(data.usuario, data.saldo ?? 0);
  };

  /* Staff login — must have rol != cliente */
  const loginEmpleado = async (email: string, password: string) => {
    const res = await fetch("/api/sesiones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Credenciales incorrectas");
    }
    const data = await res.json();
    if (data.usuario.rol === "cliente") {
      throw new Error("Acceso restringido al personal");
    }
    setUsuario(data.usuario);
    setSaldo(data.saldo ?? 0);
    persist(data.usuario, data.saldo ?? 0);
  };

  const logout = () => {
    setUsuario(null);
    setSaldo(0);
    sessionStorage.removeItem("sw_session");
  };

  const refreshSaldo = async () => {
    if (!usuario) return;
    try {
      const res = await fetch(`/api/monedero/${usuario.id}`);
      if (res.ok) {
        const data = await res.json();
        setSaldo(data.saldo);
        persist(usuario, data.saldo);
      }
    } catch {/* ignore */}
  };

  return (
    <AuthContext.Provider
      value={{ usuario, saldo, loading, login, loginEmpleado, logout, refreshSaldo, setSaldo }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function isStaff(rol: Rol) {
  return rol === "operador" || rol === "admin";
}
