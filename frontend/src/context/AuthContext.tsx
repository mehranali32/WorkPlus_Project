import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { authService } from "../services/authService";
import { setCurrency } from "../utils/format";
import type { Company, LoginPayload, User } from "../types";

interface AuthContextValue {
  user: User | null;
  company: Company | null;
  loading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  logout: () => Promise<void>;
  setSession: (user: User, company: Company) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);

  // Always set the currency BEFORE the screen re-renders, so amounts show the symbol
  const apply = useCallback((u: User | null, c: Company | null) => {
    setCurrency(c?.currency);
    setUser(u);
    setCompany(c);
  }, []);

  useEffect(() => {
    authService
      .me()
      .then((d) => apply(d.user, d.company))
      .catch(() => apply(null, null))
      .finally(() => setLoading(false));
  }, [apply]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const data = await authService.login(payload);
      apply(data.user, data.company);
      return data.user;
    },
    [apply]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      apply(null, null);
    }
  }, [apply]);

  return (
    <AuthContext.Provider value={{ user, company, loading, login, logout, setSession: apply }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}