"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { MovimientoMonedero } from "@/types";

export default function MonederoScreen() {
  const { usuario, saldo, setSaldo } = useAuth();
  const [movimientos, setMovimientos] = useState<MovimientoMonedero[]>([]);
  const [amount,  setAmount]  = useState(100);
  const [method,  setMethod]  = useState("tarjeta");
  const [busy,    setBusy]    = useState(false);
  const [error,   setError]   = useState("");

  const fetchMonedero = useCallback(async () => {
    if (!usuario) return;
    const res  = await fetch(`/api/monedero/${usuario.id}`);
    const data = await res.json();
    if (res.ok) {
      setSaldo(data.saldo);
      setMovimientos(data.movimientos ?? []);
    }
  }, [usuario, setSaldo]);

  useEffect(() => { fetchMonedero(); }, [fetchMonedero]);

  const handleRecargar = async () => {
    setBusy(true); setError("");
    try {
      const res = await fetch(`/api/monedero/${usuario!.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ monto: amount, metodo_pago: method }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await fetchMonedero();
      alert(`✅ Recargaste $${amount} con ${method}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al recargar");
    } finally {
      setBusy(false);
    }
  };

  const tipoLabel: Record<string, string> = {
    recarga:      "Recarga",
    pago_lavado:  "Lavado",
    pago_secado:  "Secado",
    pago_pedido:  "Pedido",
    reembolso:    "Reembolso",
    ajuste_admin: "Ajuste",
  };

  return (
    <div className="screen-wrap">
      <div className="page-header">
        <h1 className="page-title">Monedero</h1>
        <p className="page-sub">Gestiona tu saldo virtual</p>
      </div>

      {error && <div className="reg-error">{error}</div>}

      <div className="saldo-banner">
        <div className="saldo-label">Saldo disponible</div>
        <div className="saldo-amount">${Number(saldo).toFixed(2)}</div>
        <div className="saldo-sub">Disponible para usar</div>
      </div>

      <div className="monedero-layout">
        <div className="card">
          <div className="card-title">Recargar saldo</div>
          <div className="amounts-row">
            {[50, 100, 200, 500].map(amt => (
              <button key={amt} className={`amt-chip ${amount === amt ? "active" : ""}`} onClick={() => setAmount(amt)}>
                ${amt}
              </button>
            ))}
          </div>
          <div className="metodo-row">
            <button className={`metodo-btn ${method === "tarjeta"    ? "active" : ""}`} onClick={() => setMethod("tarjeta")}>💳 Tarjeta</button>
            <button className={`metodo-btn ${method === "efectivo"   ? "active" : ""}`} onClick={() => setMethod("efectivo")}>💵 Efectivo</button>
            <button className={`metodo-btn ${method === "transferencia" ? "active" : ""}`} onClick={() => setMethod("transferencia")}>🏦 Transfer.</button>
          </div>
          <button className="btn btn-primary" onClick={handleRecargar} disabled={busy}>
            {busy ? "Procesando…" : `Recargar $${amount}`}
          </button>
        </div>

        <div className="card">
          <div className="card-title">Historial</div>
          {movimientos.length === 0
            ? <p className="card-sub">Sin movimientos.</p>
            : movimientos.slice(0, 20).map(tx => (
              <div className="tx-item" key={tx.id}>
                <div>
                  <div className="tx-desc">{tipoLabel[tx.tipo] ?? tx.tipo}</div>
                  <div className="tx-date">
                    {tx.descripcion && <span>{tx.descripcion} · </span>}
                    {new Date(tx.creado_en).toLocaleDateString("es-MX")}
                  </div>
                </div>
                <div className={`tx-amt ${tx.monto > 0 ? "pos" : "neg"}`}>
                  {tx.monto > 0 ? "+" : ""}${Math.abs(tx.monto)}
                </div>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}
