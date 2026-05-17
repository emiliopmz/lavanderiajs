"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { Equipo, Reservacion } from "@/types";

const DIAS  = ["Do","Lu","Ma","Mi","Ju","Vi","Sá"];
const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const HORAS = ["08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00","19:00","20:00"];

function getCalDays(y: number, m: number) {
  return {
    first: new Date(y, m, 1).getDay(),
    days:  new Date(y, m + 1, 0).getDate(),
  };
}

function isoDate(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

interface Props { sucursalId: string }

export default function ReservasScreen({ sucursalId }: Props) {
  const { usuario } = useAuth();
  const now = new Date();

  const [equipos,    setEquipos]    = useState<Equipo[]>([]);
  const [reservas,   setReservas]   = useState<Reservacion[]>([]);
  const [ocupadas,   setOcupadas]   = useState<Set<string>>(new Set());

  const [calY, setCalY] = useState(now.getFullYear());
  const [calM, setCalM] = useState(now.getMonth());
  const [calD, setCalD] = useState<number | null>(null);

  const [hora,    setHora]    = useState<string | null>(null);
  const [equipoId, setEquipoId] = useState("");

  const [busy,  setBusy]  = useState(false);
  const [error, setError] = useState("");

  /* Fetch machines */
  useEffect(() => {
    fetch(`/api/equipos?sucursal_id=${sucursalId}`)
      .then(r => r.json())
      .then(data => {
        const disponibles = (data as Equipo[]).filter(e => e.estado !== "inactiva");
        setEquipos(disponibles);
        if (disponibles.length > 0) setEquipoId(disponibles[0].id);
      });
  }, [sucursalId]);

  /* Fetch user reservations */
  const fetchMisReservas = useCallback(() => {
    if (!usuario) return;
    fetch(`/api/reservaciones?usuario_id=${usuario.id}`)
      .then(r => r.json())
      .then(setReservas);
  }, [usuario]);

  useEffect(() => { fetchMisReservas(); }, [fetchMisReservas]);

  /* Check availability when day or machine changes */
  useEffect(() => {
    if (!calD || !equipoId) return;
    const fecha = isoDate(calY, calM, calD);
    fetch(`/api/reservaciones?equipo_id=${equipoId}&fecha=${fecha}`)
      .then(r => r.json())
      .then((data: Reservacion[]) => {
        const horasOcupadas = new Set(data.map(r => r.hora_inicio.slice(0, 5)));
        setOcupadas(horasOcupadas);
        if (hora && horasOcupadas.has(hora)) setHora(null);
      });
  }, [calD, equipoId, calY, calM, hora]);

  const prevMonth = () => {
    if (calM === 0) { setCalY(y => y - 1); setCalM(11); }
    else setCalM(m => m - 1);
    setCalD(null); setHora(null);
  };
  const nextMonth = () => {
    if (calM === 11) { setCalY(y => y + 1); setCalM(0); }
    else setCalM(m => m + 1);
    setCalD(null); setHora(null);
  };

  const handleReservar = async () => {
    if (!calD || !hora || !usuario || !equipoId) return setError("Selecciona día, hora y máquina.");
    setBusy(true); setError("");

    const fecha = isoDate(calY, calM, calD);
    const [h, min] = hora.split(":");
    const horaFin = `${String(Number(h) + 1).padStart(2, "0")}:${min}`;

    try {
      const res = await fetch("/api/reservaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario_id:  usuario.id,
          equipo_id:   equipoId,
          sucursal_id: sucursalId,
          fecha,
          hora_inicio: hora,
          hora_fin:    horaFin,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      fetchMisReservas();
      setCalD(null); setHora(null);
      alert("✅ Reserva creada correctamente");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al reservar");
    } finally {
      setBusy(false);
    }
  };

  const { first, days } = getCalDays(calY, calM);

  const estadoBadge: Record<string, string> = {
    confirmada: "confirmed",
    pendiente:  "pending",
    completada: "confirmed",
    cancelada:  "danger",
    no_show:    "danger",
  };

  return (
    <div className="screen-wrap">
      <div className="page-header">
        <h1 className="page-title">Reservaciones</h1>
        <p className="page-sub">Agenda tu turno con anticipación</p>
      </div>

      {error && <div className="reg-error">{error}</div>}

      <div className="reservas-layout">
        {/* LEFT: calendar + hours */}
        <div className="res-left">
          <div className="card">
            <div className="cal-header">
              <button className="cal-nav-btn" onClick={prevMonth}>‹</button>
              <div className="cal-month">{MESES[calM]} {calY}</div>
              <button className="cal-nav-btn" onClick={nextMonth}>›</button>
            </div>
            <div className="cal-days-header">
              {DIAS.map(d => <div key={d} className="cal-day-label">{d}</div>)}
            </div>
            <div className="cal-grid">
              {Array.from({ length: first }).map((_, i) => <div key={`e${i}`} className="cal-day empty" />)}
              {Array.from({ length: days }).map((_, i) => {
                const d = i + 1;
                const isPast = new Date(calY, calM, d) < new Date(now.getFullYear(), now.getMonth(), now.getDate());
                const isToday = d === now.getDate() && calM === now.getMonth() && calY === now.getFullYear();
                return (
                  <div
                    key={d}
                    className={`cal-day ${isToday ? "today" : ""} ${calD === d ? "selected" : ""} ${isPast ? "past" : ""}`}
                    onClick={() => !isPast && (setCalD(d), setHora(null))}
                  >{d}</div>
                );
              })}
            </div>

            {calD && (
              <div style={{ marginTop: 14 }}>
                <div className="field-label" style={{ marginBottom: 8 }}>Hora</div>
                <div className="horas-grid">
                  {HORAS.map(h => {
                    const taken = ocupadas.has(h);
                    return (
                      <button
                        key={h}
                        disabled={taken}
                        className={`hora-chip ${hora === h ? "active" : ""} ${taken ? "taken" : ""}`}
                        onClick={() => !taken && setHora(h)}
                        title={taken ? "Horario ocupado" : ""}
                      >
                        {taken ? <s>{h}</s> : h}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: machine + list */}
        <div className="res-right">
          <div className="card">
            <div className="card-title">Máquina</div>
            <select className="inp" value={equipoId} onChange={e => setEquipoId(e.target.value)}>
              {equipos.map(m => (
                <option key={m.id} value={m.id}>{m.nombre} — {m.tipo_nombre}</option>
              ))}
            </select>

            {calD && hora && (
              <div className="res-preview">
                <div className="rp-row"><span>📅</span> {calD} de {MESES[calM]}</div>
                <div className="rp-row"><span>🕐</span> {hora}</div>
                <div className="rp-row"><span>🫧</span> {equipos.find(e => e.id === equipoId)?.nombre}</div>
              </div>
            )}

            <button
              className="btn btn-primary"
              style={{ marginTop: 12 }}
              onClick={handleReservar}
              disabled={busy}
            >
              {busy ? "Reservando…" : "Confirmar reserva"}
            </button>
          </div>

          <div className="card">
            <div className="card-title">Mis reservas</div>
            {reservas.length === 0
              ? <p className="card-sub">Sin reservas aún.</p>
              : reservas.map(r => (
                <div key={r.id} className="res-item" style={{ flexDirection: "column", alignItems: "flex-start", gap: 4 }}>
                  <div style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                        {/* Código que el cliente muestra en sucursal */}
                        <span
                          className="reserva-code-badge"
                          title="Muestra este código en sucursal"
                        >
                          {r.id.replace(/-/g, "").slice(0, 6).toUpperCase()}
                        </span>
                        <span className="res-item-name">{r.equipo_nombre}</span>
                      </div>
                      <div className="res-item-fecha">
                        {new Date(r.fecha).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}
                        {" · "}{r.hora_inicio?.slice(0, 5)}
                      </div>
                    </div>
                    <span className={`res-badge ${estadoBadge[r.estado] ?? "pending"}`}>{r.estado}</span>
                  </div>
                  <p style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>
                    📌 Presenta el código al llegar a sucursal
                  </p>
                </div>
              ))
            }
          </div>
        </div>
      </div>
    </div>
  );
}
