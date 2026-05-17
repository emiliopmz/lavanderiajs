"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { Equipo } from "@/types";

interface Props { sucursalId: string }

export default function ActivarScreen({ sucursalId }: Props) {
  const { usuario, refreshSaldo } = useAuth();
  const [equipos,  setEquipos]  = useState<Equipo[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [busy,     setBusy]     = useState(false);
  const [error,    setError]    = useState("");

  const fetchEquipos = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch(`/api/equipos?sucursal_id=${sucursalId}`);
      const data = await res.json();
      setEquipos(data);
    } catch {
      setError("No se pudieron cargar las máquinas.");
    } finally {
      setLoading(false);
    }
  }, [sucursalId]);

  useEffect(() => {
    fetchEquipos();
    const interval = setInterval(fetchEquipos, 30_000); // refresh every 30s
    return () => clearInterval(interval);
  }, [fetchEquipos]);

  const handleActivar = async () => {
    if (!selected || !usuario) return;
    const equipo = equipos.find(e => e.id === selected);
    if (!equipo) return;

    setBusy(true); setError("");
    try {
      const res = await fetch("/api/ciclos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario_id:  usuario.id,
          equipo_id:   selected,
          sucursal_id: sucursalId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      await refreshSaldo();
      await fetchEquipos();
      setSelected(null);
      alert(`✅ ¡Máquina activada! Costo: $${equipo.precio_ciclo}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al activar");
    } finally {
      setBusy(false);
    }
  };

  const selectedEquipo = equipos.find(e => e.id === selected);

  const estadoLabel: Record<string, string> = {
    disponible:   "Disponible",
    ocupada:      "Ocupada",
    mantenimiento:"Mantenimiento",
    inactiva:     "Inactiva",
  };

  return (
    <div className="screen-wrap">
      <div className="page-header">
        <h1 className="page-title">Activar equipo</h1>
        <p className="page-sub">Selecciona una máquina disponible</p>
      </div>

      {error && <div className="reg-error">{error}</div>}

      {loading ? (
        <div className="card" style={{ textAlign: "center", padding: 32 }}>
          <div style={{ fontSize: 32 }}>🫧</div>
          <p className="card-sub" style={{ marginTop: 8 }}>Cargando máquinas…</p>
        </div>
      ) : (
        <>
          <div className="machine-grid">
            {equipos.map(m => (
              <div
                key={m.id}
                className={`machine-card ${m.estado} ${selected === m.id ? "selected" : ""}`}
                onClick={() => m.estado === "disponible" && setSelected(m.id)}
              >
                <div className="mc-top">
                  <div className="mc-icon">
                    {m.tipo_nombre?.toLowerCase().includes("secadora") ? "♨️" : "🫧"}
                  </div>
                  <span className={`mc-badge ${m.estado}`}>
                    {estadoLabel[m.estado] ?? m.estado}
                  </span>
                </div>
                <div className="mc-name">{m.nombre}</div>
                <div className="mc-cap">
                  {m.tipo_nombre} · {m.capacidad_kg} kg
                </div>
                {m.estado === "ocupada" && (m as any).minutos_restantes != null && (
                  <div className="mc-ciclo">
                    ⏱ {(m as any).minutos_restantes} min restantes
                  </div>
                )}
                {m.estado === "disponible" && (
                  <button
                    className={`mc-btn ${selected === m.id ? "active" : ""}`}
                    onClick={e => { e.stopPropagation(); setSelected(m.id); }}
                  >
                    {selected === m.id ? "✓ Seleccionada" : `Usar · $${m.precio_ciclo}`}
                  </button>
                )}
              </div>
            ))}
          </div>

          {selected && selectedEquipo && (
            <div className="confirm-bar">
              <div>
                <div className="cb-label">Máquina seleccionada</div>
                <div className="cb-name">{selectedEquipo.nombre}</div>
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleActivar}
                disabled={busy}
              >
                {busy ? "Activando…" : `Activar · $${selectedEquipo.precio_ciclo}`}
              </button>
            </div>
          )}
        </>
      )}

      <button
        className="btn"
        style={{ background: "var(--border)", color: "var(--text2)", marginTop: 12 }}
        onClick={fetchEquipos}
      >
        🔄 Actualizar estados
      </button>
    </div>
  );
}
