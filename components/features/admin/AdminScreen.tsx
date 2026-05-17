"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { Pedido, Reservacion, Equipo } from "@/types";

type AdminTab = "pedidos" | "reservas" | "maquinas";

const PEDIDO_ESTADOS = [
  "pendiente","confirmado","recolectado","en_proceso","listo","en_camino","entregado","cancelado"
] as const;

const RESERVA_ESTADOS = [
  "pendiente","confirmada","cancelada","completada","no_show"
] as const;

const ESTADO_BADGE: Record<string, string> = {
  entregado:"confirmed", completada:"confirmed",
  en_proceso:"inprogress", en_camino:"inprogress", listo:"inprogress",
  recolectado:"inprogress", confirmado:"inprogress", confirmada:"inprogress",
  pendiente:"pending",
  cancelado:"danger", cancelada:"danger", no_show:"danger",
};

const ESTADO_LABEL: Record<string, string> = {
  pendiente:"Pendiente", confirmada:"Confirmada", cancelada:"Cancelada",
  completada:"Completada", no_show:"No se presentó",
};

/* Genera el código visual de 6 caracteres a partir del UUID */
function codigoReserva(id: string) {
  return id.replace(/-/g, "").slice(0, 6).toUpperCase();
}

export default function AdminScreen() {
  const { usuario } = useAuth();
  const [tab, setTab] = useState<AdminTab>("pedidos");

  const [pedidos,  setPedidos]  = useState<Pedido[]>([]);
  const [reservas, setReservas] = useState<Reservacion[]>([]);
  const [equipos,  setEquipos]  = useState<Equipo[]>([]);

  /* Reserva lookup */
  const [busqueda,        setBusqueda]        = useState("");
  const [reservaEncontrada, setReservaEncontrada] = useState<Reservacion | null | "not_found">(null);
  const [buscando,        setBuscando]        = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error,  setError]  = useState("");

  const fetchAll = useCallback(() => {
    fetch("/api/pedidos").then(r => r.json()).then(setPedidos);
    fetch("/api/reservaciones").then(r => r.json()).then(setReservas);
    fetch("/api/equipos").then(r => r.json()).then(setEquipos);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  /* ── Buscar reserva por código o nombre ── */
  const handleBuscar = () => {
    const q = busqueda.trim().toUpperCase();
    if (!q) return;
    setBuscando(true);
    setReservaEncontrada(null);

    // Buscar por código (primeros 6 chars del UUID sin guiones)
    // O por nombre de usuario (case-insensitive)
    const found = reservas.find(r =>
      codigoReserva(r.id) === q ||
      r.usuario_nombre?.toUpperCase().includes(q) ||
      r.id.replace(/-/g, "").toUpperCase().startsWith(q)
    );

    setTimeout(() => {          // pequeño delay para feedback visual
      setReservaEncontrada(found ?? "not_found");
      setBuscando(false);
    }, 400);
  };

  /* ── Actualizar estado de pedido ── */
  const updatePedido = async (id: string, estado: string) => {
    setBusyId(id); setError("");
    try {
      const res = await fetch("/api/pedidos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, estado }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      fetchAll();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally { setBusyId(null); }
  };

  /* ── Actualizar estado de reserva ── */
  const updateReserva = async (id: string, estado: string) => {
    setBusyId(id); setError("");
    try {
      const res = await fetch("/api/reservaciones", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, estado }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      // Si la reserva encontrada es la misma, actualizarla en el estado local
      if (reservaEncontrada && reservaEncontrada !== "not_found" && reservaEncontrada.id === id) {
        setReservaEncontrada({ ...reservaEncontrada, estado: estado as any });
      }
      fetchAll();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally { setBusyId(null); }
  };

  const estadoEquipoLabel: Record<string, string> = {
    disponible:"Disponible", ocupada:"Ocupada",
    mantenimiento:"Mantenimiento", inactiva:"Inactiva",
  };

  return (
    <div className="screen-wrap">
      <div className="page-header">
        <h1 className="page-title">
          Panel de empleado{" "}
          <span className={`res-badge ${usuario?.rol === "admin" ? "confirmed" : "inprogress"}`}>
            {usuario?.rol}
          </span>
        </h1>
        <p className="page-sub">Gestión de operaciones · Smart-Wash</p>
      </div>

      {error && <div className="reg-error">{error}</div>}

      {/* Tabs */}
      <div className="auth-tabs" style={{ marginBottom: 20 }}>
        {(["pedidos","reservas","maquinas"] as AdminTab[]).map(t => (
          <button
            key={t}
            className={`auth-tab ${tab === t ? "active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t === "pedidos" ? "🧺 Pedidos" : t === "reservas" ? "📅 Reservas" : "🫧 Máquinas"}
          </button>
        ))}
      </div>

      {/* ══════════════ PEDIDOS ══════════════ */}
      {tab === "pedidos" && (
        <div className="card">
          <div className="card-title">Todos los pedidos</div>
          {pedidos.length === 0
            ? <p className="card-sub">Sin pedidos.</p>
            : pedidos.map(p => (
              <div key={p.id} className="pedido-hist-item">
                <div className="phi-top">
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <span className="phi-id">{p.id.slice(0, 8).toUpperCase()}</span>
                    <span style={{ fontSize: 12, color: "var(--text3)" }}>{p.usuario_nombre}</span>
                  </div>
                  <span className={`res-badge ${ESTADO_BADGE[p.estado] ?? "pending"}`}>{p.estado}</span>
                </div>
                <div className="phi-dir">📍 {p.direccion_texto}</div>
                <div className="phi-meta">
                  {p.kilos_estimados} kg est. · ${p.total} ·{" "}
                  {new Date(p.creado_en).toLocaleDateString("es-MX")}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {PEDIDO_ESTADOS.filter(e => e !== p.estado).map(e => (
                    <button
                      key={e}
                      disabled={busyId === p.id}
                      className="hora-chip"
                      style={{ fontSize: 11, padding: "4px 8px" }}
                      onClick={() => updatePedido(p.id, e)}
                    >
                      → {e}
                    </button>
                  ))}
                </div>
              </div>
            ))
          }
        </div>
      )}

      {/* ══════════════ RESERVAS ══════════════ */}
      {tab === "reservas" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* ── Buscador por código clave ── */}
          <div className="card">
            <div className="card-title">🔍 Buscar reserva</div>
            <p className="card-sub">
              Ingresa el <strong>código de 6 caracteres</strong> que el cliente recibió al reservar,
              o escribe su nombre.
            </p>

            <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
              <div className="input-wrap" style={{ flex: 1, marginBottom: 0 }}>
                <div className="field-label">Código o nombre</div>
                <input
                  className="inp lookup-input"
                  placeholder="Ej. A3F9C2 · Juan Pérez"
                  value={busqueda}
                  onChange={e => {
                    setBusqueda(e.target.value);
                    setReservaEncontrada(null);
                  }}
                  onKeyDown={e => e.key === "Enter" && handleBuscar()}
                  style={{ textTransform: "uppercase", letterSpacing: "0.05em" }}
                />
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleBuscar}
                disabled={buscando || !busqueda.trim()}
                style={{ marginBottom: 0, height: 46 }}
              >
                {buscando ? "…" : "Buscar"}
              </button>
            </div>

            {/* Resultado */}
            {reservaEncontrada === "not_found" && (
              <div className="lookup-result not-found">
                <span>❌</span>
                <span>No se encontró ninguna reserva con ese código o nombre.</span>
              </div>
            )}

            {reservaEncontrada && reservaEncontrada !== "not_found" && (
              <div className="lookup-result found">
                <div className="lookup-header">
                  <div>
                    <div className="lookup-code">{codigoReserva(reservaEncontrada.id)}</div>
                    <div className="lookup-cliente">{reservaEncontrada.usuario_nombre}</div>
                  </div>
                  <span className={`res-badge ${ESTADO_BADGE[reservaEncontrada.estado] ?? "pending"}`}>
                    {ESTADO_LABEL[reservaEncontrada.estado] ?? reservaEncontrada.estado}
                  </span>
                </div>

                <div className="lookup-details">
                  <div className="lookup-detail-row">
                    <span>🫧</span>
                    <span>{reservaEncontrada.equipo_nombre}</span>
                  </div>
                  <div className="lookup-detail-row">
                    <span>📅</span>
                    <span>
                      {new Date(reservaEncontrada.fecha).toLocaleDateString("es-MX", {
                        weekday: "long", day: "numeric", month: "long"
                      })}
                    </span>
                  </div>
                  <div className="lookup-detail-row">
                    <span>🕐</span>
                    <span>{reservaEncontrada.hora_inicio?.slice(0, 5)} — {reservaEncontrada.hora_fin?.slice(0, 5)}</span>
                  </div>
                </div>

                {/* Acciones rápidas */}
                <div style={{ marginTop: 12 }}>
                  <div className="field-label" style={{ marginBottom: 6 }}>Cambiar estado</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {RESERVA_ESTADOS.filter(e => e !== reservaEncontrada.estado).map(e => (
                      <button
                        key={e}
                        disabled={busyId === reservaEncontrada.id}
                        className={`lookup-action-btn ${e === "confirmada" ? "confirm" : e === "cancelada" ? "cancel" : e === "completada" ? "complete" : ""}`}
                        onClick={() => updateReserva(reservaEncontrada.id, e)}
                      >
                        {e === "confirmada"  ? "✅ Confirmar" :
                         e === "completada"  ? "🏁 Marcar completada" :
                         e === "cancelada"   ? "❌ Cancelar" :
                         e === "no_show"     ? "👻 No se presentó" :
                         `→ ${e}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── Lista completa ── */}
          <div className="card">
            <div className="card-title">Todas las reservas</div>
            <p className="card-sub">
              Los códigos en azul son los que el cliente debe presentar.
            </p>
            {reservas.length === 0
              ? <p className="card-sub">Sin reservas.</p>
              : reservas.map(r => (
                <div key={r.id} className="res-item" style={{ flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
                  <div style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      {/* Código clave destacado */}
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                        <span className="reserva-code-badge">{codigoReserva(r.id)}</span>
                        <span className="res-item-name">{r.equipo_nombre}</span>
                      </div>
                      <div className="res-item-fecha">
                        {r.usuario_nombre} ·{" "}
                        {new Date(r.fecha).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}
                        {" "}{r.hora_inicio?.slice(0, 5)}
                      </div>
                    </div>
                    <span className={`res-badge ${ESTADO_BADGE[r.estado] ?? "pending"}`}>{r.estado}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {RESERVA_ESTADOS.filter(e => e !== r.estado).map(e => (
                      <button
                        key={e}
                        disabled={busyId === r.id}
                        className="hora-chip"
                        style={{ fontSize: 11, padding: "4px 8px" }}
                        onClick={() => updateReserva(r.id, e)}
                      >
                        → {e}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            }
          </div>
        </div>
      )}

      {/* ══════════════ MÁQUINAS ══════════════ */}
      {tab === "maquinas" && (
        <div className="machine-grid">
          {equipos.map(m => (
            <div key={m.id} className={`machine-card ${m.estado}`} style={{ cursor: "default" }}>
              <div className="mc-top">
                <div className="mc-icon">
                  {m.tipo_nombre?.toLowerCase().includes("secadora") ? "♨️" : "🫧"}
                </div>
                <span className={`mc-badge ${m.estado}`}>{estadoEquipoLabel[m.estado]}</span>
              </div>
              <div className="mc-name">{m.nombre}</div>
              <div className="mc-cap">{m.tipo_nombre} · {m.capacidad_kg} kg</div>
              <div className="mc-cap" style={{ marginTop: 4 }}>Precio: ${m.precio_ciclo}/ciclo</div>
              {m.notas && <div className="mc-ciclo">{m.notas}</div>}
            </div>
          ))}
        </div>
      )}

      <button
        className="btn"
        style={{ background: "var(--border)", color: "var(--text2)", marginTop: 16 }}
        onClick={fetchAll}
      >
        🔄 Actualizar todo
      </button>
    </div>
  );
}
