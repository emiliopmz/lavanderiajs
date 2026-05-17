"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { Pedido } from "@/types";

interface Props { sucursalId: string }

const ESTADO_BADGE: Record<string, string> = {
  entregado:   "confirmed",
  en_proceso:  "inprogress",
  en_camino:   "inprogress",
  listo:       "inprogress",
  recolectado: "inprogress",
  confirmado:  "pending",
  pendiente:   "pending",
  cancelado:   "danger",
};

const ESTADO_LABEL: Record<string, string> = {
  pendiente:   "Pendiente",
  confirmado:  "Confirmado",
  recolectado: "Recolectado",
  en_proceso:  "En proceso",
  listo:       "Listo",
  en_camino:   "En camino",
  entregado:   "Entregado",
  cancelado:   "Cancelado",
};

export default function PedidoScreen({ sucursalId }: Props) {
  const { usuario, refreshSaldo } = useAuth();
  const [direccion, setDireccion] = useState("");
  const [kilos,     setKilos]     = useState(5);
  const [notas,     setNotas]     = useState("");
  const [pedidos,   setPedidos]   = useState<Pedido[]>([]);
  const [busy,      setBusy]      = useState(false);
  const [error,     setError]     = useState("");

  const fetchPedidos = useCallback(() => {
    if (!usuario) return;
    fetch(`/api/pedidos?usuario_id=${usuario.id}`)
      .then(r => r.json())
      .then(setPedidos);
  }, [usuario]);

  useEffect(() => { fetchPedidos(); }, [fetchPedidos]);

  const handleSolicitar = async () => {
    if (!direccion.trim()) return setError("Ingresa tu dirección.");
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario_id:      usuario!.id,
          sucursal_id:     sucursalId,
          direccion_texto: direccion.trim(),
          kilos_estimados: kilos,
          notas_cliente:   notas || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await refreshSaldo();
      fetchPedidos();
      setDireccion(""); setNotas("");
      alert(`✅ Pedido creado. Se descontaron $${data.total} de tu monedero.`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al crear pedido");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen-wrap">
      <div className="page-header">
        <h1 className="page-title">Pedido a domicilio</h1>
        <p className="page-sub">Recogemos y entregamos tu ropa</p>
      </div>

      {error && <div className="reg-error">{error}</div>}

      <div className="pedido-layout">
        {/* Form */}
        <div className="card">
          <div className="card-title">Nuevo pedido</div>

          <div className="input-wrap">
            <div className="field-label">Dirección de recolección</div>
            <input
              className="inp"
              placeholder="Ej. Av. Hidalgo 123, Col. Centro"
              value={direccion}
              onChange={e => setDireccion(e.target.value)}
            />
          </div>

          <div className="input-wrap">
            <div className="field-label">Kilos aproximados</div>
            <div className="kg-chips">
              {[3, 5, 8, 10, 15].map(k => (
                <button
                  key={k}
                  className={`amt-chip ${kilos === k ? "active" : ""}`}
                  onClick={() => setKilos(k)}
                >{k} kg</button>
              ))}
            </div>
          </div>

          <div className="input-wrap">
            <div className="field-label">Notas <span className="opt">(opcional)</span></div>
            <input
              className="inp"
              placeholder="Instrucciones especiales, referencias…"
              value={notas}
              onChange={e => setNotas(e.target.value)}
            />
          </div>

          <div className="ped-total-row">
            <span className="total-key">Total estimado</span>
            <span className="total-pill">${kilos * 12}</span>
          </div>

          <button
            className="btn btn-primary"
            style={{ marginTop: 12 }}
            onClick={handleSolicitar}
            disabled={busy}
          >
            {busy ? "Solicitando…" : "Solicitar pedido"}
          </button>
        </div>

        {/* History */}
        <div className="card">
          <div className="card-title">Mis pedidos</div>
          {pedidos.length === 0
            ? <p className="card-sub">Sin pedidos aún.</p>
            : pedidos.map(p => (
              <div key={p.id} className="pedido-hist-item">
                <div className="phi-top">
                  <span className="phi-id">{p.id.slice(0, 8).toUpperCase()}</span>
                  <span className={`res-badge ${ESTADO_BADGE[p.estado] ?? "pending"}`}>
                    {ESTADO_LABEL[p.estado] ?? p.estado}
                  </span>
                </div>
                <div className="phi-dir">📍 {p.direccion_texto}</div>
                <div className="phi-meta">
                  {p.kilos_estimados} kg estimados ·{" "}
                  {new Date(p.creado_en).toLocaleDateString("es-MX")} ·{" "}
                  <strong>${p.total}</strong>
                </div>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}
