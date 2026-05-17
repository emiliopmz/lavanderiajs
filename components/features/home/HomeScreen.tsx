"use client";

import { useAuth } from "@/lib/auth-context";

type Screen = "home" | "activar" | "reservas" | "pedido" | "monedero" | "perfil" | "admin";

interface Props {
  onNavigate: (s: Screen) => void;
}

export default function HomeScreen({ onNavigate }: Props) {
  const { usuario, saldo } = useAuth();

  return (
    <div className="screen-wrap">
      <div className="page-header">
        <h1 className="page-title">Bienvenido, {usuario?.nombre?.split(" ")[0]} 👋</h1>
        <p className="page-sub">¿Qué necesitas hoy?</p>
      </div>

      {/* Quick balance */}
      <div className="quick-saldo">
        <div>
          <div className="qs-label">Saldo disponible</div>
          <div className="qs-amt">${Number(saldo).toFixed(2)}</div>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => onNavigate("monedero")}>
          Recargar
        </button>
      </div>

      {/* Services grid */}
      <div className="services-grid">
        {[
          { id: "activar",  icon: "🫧", label: "Activar",  desc: "Usa una máquina ahora" },
          { id: "reservas", icon: "📅", label: "Reservas", desc: "Agenda tu lavado" },
          { id: "pedido",   icon: "🧺", label: "Pedido",   desc: "Servicio a domicilio" },
          { id: "monedero", icon: "💳", label: "Monedero", desc: "Gestiona tu saldo" },
        ].map(s => (
          <div key={s.id} className="svc-card" onClick={() => onNavigate(s.id as Screen)}>
            <div className="svc-icon">{s.icon}</div>
            <div className="svc-name">{s.label}</div>
            <div className="svc-desc">{s.desc}</div>
          </div>
        ))}
      </div>

      {/* Prices */}
      <div className="section-label" style={{ marginTop: 8 }}>Tarifas</div>
      <div className="prices-row">
        <div className="price-card">
          <div className="price-card-name">Lavado</div>
          <div className="price-card-price">$40</div>
          <div className="price-card-unit">por carga</div>
          <div className="price-card-img">🫧</div>
        </div>
        <div className="price-card pedido">
          <div className="price-card-name">Pedido</div>
          <div className="price-card-price">$12/kg</div>
          <div className="price-card-unit">a domicilio</div>
          <div className="price-card-img">🚚</div>
        </div>
      </div>
    </div>
  );
}
