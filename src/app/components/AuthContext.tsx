"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  AuthUser,
  getAccessToken,
  getStoredUser,
  saveAuth,
  clearAuth,
  authHeaders,
} from "@/lib/auth-client";
import { keepSession, msLeft } from "@/lib/session";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const end = useCallback(() => { clearAuth(); setUser(null); }, []);

  // On mount, restore the login, renewing it first when it has run out. Only a login the
  // server refuses is ended; a server or network problem never signs anyone out.
  useEffect(() => {
    const stored = getStoredUser();
    if (!stored || !getAccessToken()) { setIsLoading(false); return; }
    let live = true;
    (async () => {
      if (msLeft(getAccessToken()) > 0) setUser(stored);
      const state = await keepSession();
      if (!live) return;
      if (state === "ended") { end(); return; }
      setUser(stored);
      const res = await fetch("/api/auth/me", { headers: authHeaders() }).catch(() => null);
      const fresh = res?.ok ? await res.json().catch(() => null) : null;
      if (!live || !getAccessToken()) return;            // logged out meanwhile
      if (fresh) setUser(fresh);
      else if (res?.status === 401 && state === "ok") end();
    })().finally(() => { if (live) setIsLoading(false); });
    return () => { live = false; };
  }, [end]);

  // While the site is open, renew the login before it runs out (and right after the
  // phone or computer wakes up).
  useEffect(() => {
    if (!user) return;
    const check = () => {
      if (document.visibilityState === "hidden") return;
      keepSession().then((state) => { if (state === "ended") end(); });
    };
    const id = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [user, end]);

  const login = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          data?.detail ||
          data?.non_field_errors?.[0] ||
          data?.email?.[0] ||
          "Login failed. Please try again.";
        return { ok: false, error: msg };
      }
      saveAuth(data.access, data.refresh, data.user);
      setUser(data.user);
      return { ok: true };
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      const token = getAccessToken();
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({}),
      });
    } catch {}
    clearAuth();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getAccessToken();
    if (!token) return;
    const res = await fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const fresh = await res.json();
      setUser(fresh);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
