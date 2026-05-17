"use client";

import { useAuth } from "@/lib/auth-context";

interface Props { onLogout: () => void }

export default function PerfilScreen({ onLogout }: Props) {
  const { usuario, saldo } = useAuth();

  return (
    <div className="screen-wrap">
      <div className="page-header">
        <h1 className="page-title">Mi perfil</h1>
        <p className="page-sub">Gestiona tu cuenta</p>
      </div>

      <div className="perfil-layout">
        <div className="card perfil-card">
          <div className="perfil-avatar">👤</div>
          <div className="perfil-name">{usuario?.nombre}</div>
          <div className="perfil-email">{usuario?.email}</div>
          {usuario?.telefono && (
            <div className="perfil-email">{usuario.telefono}</div>
          )}
          <div style={{ marginTop: 8 }}>
            <span className={`res-badge ${usuario?.rol === "admin" ? "confirmed" : usuario?.rol === "operador" ? "inprogress" : "pending"}`}>
              {usuario?.rol}
            </span>
          </div>
        </div>

        <div className="card">
          <div className="tx-item">
            <div>
              <div className="tx-desc">💳 Saldo en monedero</div>
            </div>
            <div className="tx-amt pos">${Number(saldo).toFixed(2)}</div>
          </div>

          {[
            { icon: "🔔", label: "Notificaciones" },
            { icon: "🔒", label: "Seguridad" },
            { icon: "❓", label: "Ayuda y soporte" },
          ].map(item => (
            <div key={item.label} className="menu-item">
              <div className="menu-item-left">
                <span className="menu-icon">{item.icon}</span>
                <span className="menu-text">{item.label}</span>
              </div>
              <span className="menu-arrow">›</span>
            </div>
          ))}

          <div className="menu-item danger" onClick={onLogout}>
            <div className="menu-item-left">
              <span className="menu-icon">🚪</span>
              <span className="menu-text">Cerrar sesión</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
