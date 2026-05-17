"use client";

import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import LoginPage   from "@/components/features/auth/LoginPage";
import AppShell    from "@/components/layout/AppShell";

export default function Home() {
  const { usuario, loading } = useAuth();

  if (loading) {
    return (
      <div className="splash">
        <div className="splash-logo">🫧</div>
        <div className="splash-name">SMART-WASH</div>
      </div>
    );
  }

  if (!usuario) return <LoginPage />;

  return <AppShell />;
}
