"use client";

import { useState } from "react";
import { useAuth, isStaff } from "@/lib/auth-context";
import HomeScreen     from "@/components/features/home/HomeScreen";
import ActivarScreen  from "@/components/features/activar/ActivarScreen";
import ReservasScreen from "@/components/features/reservas/ReservasScreen";
import PedidoScreen   from "@/components/features/pedido/PedidoScreen";
import MonederoScreen from "@/components/features/monedero/MonederoScreen";
import PerfilScreen   from "@/components/features/perfil/PerfilScreen";
import AdminScreen    from "@/components/features/admin/AdminScreen";

type Screen = "home" | "activar" | "reservas" | "pedido" | "monedero" | "perfil" | "admin";

/* Activar solo aparece en el nav para staff */
const CLIENT_NAV: { id: Screen; label: string; icon: string }[] = [
  { id: "home",     label: "Inicio",   icon: "🏠" },
  { id: "reservas", label: "Reservas", icon: "📅" },
  { id: "pedido",   label: "Pedido",   icon: "🧺" },
  { id: "monedero", label: "Monedero", icon: "💳" },
  { id: "perfil",   label: "Perfil",   icon: "👤" },
];

const STAFF_NAV: { id: Screen; label: string; icon: string }[] = [
  { id: "home",     label: "Inicio",   icon: "🏠" },
  { id: "activar",  label: "Activar",  icon: "🫧" },
  { id: "reservas", label: "Reservas", icon: "📅" },
  { id: "pedido",   label: "Pedido",   icon: "🧺" },
  { id: "monedero", label: "Monedero", icon: "💳" },
  { id: "perfil",   label: "Perfil",   icon: "👤" },
];

const SUCURSAL_ID = "00000000-0000-0000-0000-000000000001";

/* Pantalla bloqueada para clientes que intenten acceder a Activar */
function AccesoDenegado() {
  return (
    <div className="screen-wrap">
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        justifyContent: "center", minHeight: 320, gap: 16, textAlign: "center",
      }}>
        <div style={{ fontSize: 56 }}>🔒</div>
        <h2 className="page-title">Acceso restringido</h2>
        <p className="page-sub" style={{ maxWidth: 300 }}>
          La activación de equipos es operada exclusivamente por el personal de Smart-Wash.
          Acércate a un empleado en sucursal para usar las máquinas.
        </p>
      </div>
    </div>
  );
}

export default function AppShell() {
  const { usuario, saldo, logout } = useAuth();
  const [screen, setScreen] = useState<Screen>("home");

  const staff = usuario ? isStaff(usuario.rol) : false;
  const navItems = staff ? STAFF_NAV : CLIENT_NAV;

  /* Protección de ruta: si cliente intenta llegar a "activar" */
  const safeNavigate = (s: Screen) => {
    if (s === "activar" && !staff) return; // silently ignore
    setScreen(s);
  };

  const renderScreen = () => {
    if (screen === "activar" && !staff) return <AccesoDenegado />;
    switch (screen) {
      case "home":     return <HomeScreen    onNavigate={safeNavigate} />;
      case "activar":  return <ActivarScreen  sucursalId={SUCURSAL_ID} />;
      case "reservas": return <ReservasScreen sucursalId={SUCURSAL_ID} />;
      case "pedido":   return <PedidoScreen   sucursalId={SUCURSAL_ID} />;
      case "monedero": return <MonederoScreen />;
      case "perfil":   return <PerfilScreen  onLogout={logout} />;
      case "admin":    return <AdminScreen />;
      default:         return <HomeScreen    onNavigate={safeNavigate} />;
    }
  };

  return (
    <div className="layout">
      {/* ── SIDEBAR (desktop) ── */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-logo">🫧</span>
          <span className="sidebar-name">SMART-WASH</span>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              className={`sidebar-item ${screen === item.id ? "active" : ""}`}
              onClick={() => safeNavigate(item.id)}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-saldo-pill">
            <div className="saldo-pill-label">Saldo</div>
            <div className="saldo-pill-amt">${Number(saldo).toFixed(2)}</div>
          </div>

          {/* Staff access button */}
          {staff && (
            <button
              className={`staff-btn ${screen === "admin" ? "active" : ""}`}
              onClick={() => setScreen("admin")}
            >
              <span>⚙️</span>
              <span>Panel empleado</span>
              <span className={`staff-rol-badge ${usuario!.rol}`}>{usuario!.rol}</span>
            </button>
          )}
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main className="main">
        {/* Mobile top bar */}
        <div className="mobile-topbar">
          <span className="home-brand">SMART-WASH</span>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {staff && (
              <button
                className="mobile-staff-btn"
                onClick={() => setScreen(screen === "admin" ? "home" : "admin")}
              >
                ⚙️
              </button>
            )}
            <span className="header-avatar">👤</span>
          </div>
        </div>

        {renderScreen()}

        {/* Bottom nav (mobile) */}
        <div className="bottom-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              className={`bnav-btn ${screen === item.id ? "active" : ""}`}
              onClick={() => safeNavigate(item.id)}
            >
              {item.icon}
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
