"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";

type Tab = "login" | "register" | "empleado";

export default function LoginPage() {
  const { login, loginEmpleado } = useAuth();
  const [tab, setTab] = useState<Tab>("login");

  /* Login */
  const [email, setEmail]   = useState("");
  const [pass,  setPass]    = useState("");
  const [error, setError]   = useState("");
  const [busy,  setBusy]    = useState(false);

  /* Registro */
  const [rNombre,   setRNombre]   = useState("");
  const [rApellido, setRApellido] = useState("");
  const [rEmail,    setREmail]    = useState("");
  const [rTel,      setRTel]      = useState("");
  const [rPass,     setRPass]     = useState("");
  const [rPassC,    setRPassC]    = useState("");
  const [rTerms,    setRTerms]    = useState(false);

  /* Empleado */
  const [eEmail, setEEmail] = useState("");
  const [ePass,  setEPass]  = useState("");

  const handleLogin = async () => {
    setError(""); setBusy(true);
    try {
      await login(email.trim(), pass);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al iniciar sesión");
    } finally { setBusy(false); }
  };

  const handleRegister = async () => {
    setError("");
    if (!rNombre || !rApellido || !rEmail || !rPass) return setError("Completa todos los campos.");
    if (rPass !== rPassC) return setError("Las contraseñas no coinciden.");
    if (!rTerms) return setError("Acepta los términos y condiciones.");
    setBusy(true);
    try {
      const res = await fetch("/api/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: `${rNombre} ${rApellido}`, email: rEmail, password: rPass, telefono: rTel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await login(rEmail, rPass);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al registrarse");
    } finally { setBusy(false); }
  };

  const handleEmpleado = async () => {
    setError(""); setBusy(true);
    try {
      await loginEmpleado(eEmail.trim(), ePass);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Acceso denegado");
    } finally { setBusy(false); }
  };

  const passStrength = (p: string) => {
    if (p.length === 0) return null;
    if (p.length < 6) return "weak";
    if (p.length < 10) return "medium";
    return "strong";
  };
  const strength = passStrength(rPass);

  return (
    <div className="login-page">
      {/* Decorative panel */}
      <div className="login-panel">
        <div className="lp-logo">🫧</div>
        <h2 className="lp-title">SMART-WASH</h2>
        <p className="lp-tagline">Tu lavandería inteligente,<br />siempre a un toque de distancia.</p>
        <div className="lp-features">
          {[
            ["🫧", "Activa máquinas al instante"],
            ["📅", "Reserva tu turno con anticipación"],
            ["🚚", "Pedidos a domicilio"],
            ["💳", "Monedero digital sin efectivo"],
          ].map(([icon, text]) => (
            <div className="lp-feat" key={text}>
              <span>{icon}</span> {text}
            </div>
          ))}
        </div>
      </div>

      {/* Auth card */}
      <div className="login-card">
        {/* Tabs */}
        <div className="auth-tabs">
          {(["login", "register", "empleado"] as Tab[]).map(t => (
            <button
              key={t}
              className={`auth-tab ${tab === t ? "active" : ""}`}
              onClick={() => { setTab(t); setError(""); }}
            >
              {t === "login" ? "Iniciar sesión" : t === "register" ? "Crear cuenta" : "Empleados"}
            </button>
          ))}
        </div>

        {error && <div className="reg-error">{error}</div>}

        {/* ── LOGIN ── */}
        {tab === "login" && (
          <div className="auth-form">
            <div className="auth-greeting">
              <span className="auth-greeting-wave">👋</span>
              <div>
                <div className="auth-greeting-title">¡Bienvenido de nuevo!</div>
                <div className="auth-greeting-sub">Ingresa tus datos para continuar.</div>
              </div>
            </div>

            <div className="input-wrap">
              <div className="field-label">Correo electrónico</div>
              <input className="inp" placeholder="correo@ejemplo.com" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="input-wrap">
              <div className="field-label">Contraseña</div>
              <input className="inp" type="password" placeholder="••••••" value={pass} onChange={e => setPass(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleLogin()} />
            </div>

            <button className="btn btn-primary" onClick={handleLogin} disabled={busy}>
              {busy ? "Entrando…" : "Entrar"}
            </button>

            <p className="auth-switch">
              ¿Aún no tienes cuenta?{" "}
              <span className="auth-switch-link" onClick={() => setTab("register")}>Regístrate gratis</span>
            </p>
          </div>
        )}

        {/* ── REGISTRO ── */}
        {tab === "register" && (
          <div className="auth-form">
            <div className="auth-greeting reg">
              <span className="auth-greeting-wave">🎉</span>
              <div>
                <div className="auth-greeting-title">¡Hola, nuevo miembro!</div>
                <div className="auth-greeting-sub">Crea tu cuenta en segundos.</div>
              </div>
            </div>

            <div className="reg-row">
              <div className="input-wrap" style={{ flex: 1 }}>
                <div className="field-label">Nombre <span className="req">*</span></div>
                <input className="inp" placeholder="Juan" value={rNombre} onChange={e => setRNombre(e.target.value)} />
              </div>
              <div className="input-wrap" style={{ flex: 1 }}>
                <div className="field-label">Apellido <span className="req">*</span></div>
                <input className="inp" placeholder="Pérez" value={rApellido} onChange={e => setRApellido(e.target.value)} />
              </div>
            </div>

            <div className="input-wrap">
              <div className="field-label">Correo electrónico <span className="req">*</span></div>
              <input className="inp" placeholder="correo@ejemplo.com" value={rEmail} onChange={e => setREmail(e.target.value)} />
            </div>
            <div className="input-wrap">
              <div className="field-label">Teléfono <span className="opt">(opcional)</span></div>
              <input className="inp" placeholder="833 000 0000" value={rTel} onChange={e => setRTel(e.target.value)} />
            </div>
            <div className="input-wrap">
              <div className="field-label">Contraseña <span className="req">*</span></div>
              <input className="inp" type="password" placeholder="Mínimo 8 caracteres" value={rPass} onChange={e => setRPass(e.target.value)} />
            </div>

            {strength && (
              <div className="pass-strength">
                <div className={`ps-bar ${strength}`} />
                <span className="ps-label">
                  {strength === "weak" ? "Débil" : strength === "medium" ? "Aceptable" : "Fuerte"}
                </span>
              </div>
            )}

            <div className="input-wrap">
              <div className="field-label">Confirmar contraseña <span className="req">*</span></div>
              <input className="inp" type="password" placeholder="Repite tu contraseña" value={rPassC} onChange={e => setRPassC(e.target.value)} />
            </div>

            <label className="terminos-row">
              <input type="checkbox" className="terminos-check" checked={rTerms} onChange={e => setRTerms(e.target.checked)} />
              <span className="terminos-text">
                Acepto los <span className="auth-switch-link">términos de servicio</span> y la{" "}
                <span className="auth-switch-link">política de privacidad</span>
              </span>
            </label>

            <button className="btn btn-primary" onClick={handleRegister} disabled={busy}>
              {busy ? "Creando cuenta…" : "Crear mi cuenta"}
            </button>

            <p className="auth-switch">
              ¿Ya tienes cuenta?{" "}
              <span className="auth-switch-link" onClick={() => setTab("login")}>Inicia sesión</span>
            </p>
          </div>
        )}

        {/* ── EMPLEADOS ── */}
        {tab === "empleado" && (
          <div className="auth-form">
            <div className="auth-greeting" style={{ background: "#fef3c7", borderColor: "#fcd34d" }}>
              <span className="auth-greeting-wave">🔐</span>
              <div>
                <div className="auth-greeting-title">Acceso de personal</div>
                <div className="auth-greeting-sub">
                  Solo para operadores y administradores de Smart-Wash.
                </div>
              </div>
            </div>

            <div className="input-wrap">
              <div className="field-label">Correo corporativo</div>
              <input className="inp" placeholder="empleado@smart-wash.com" value={eEmail} onChange={e => setEEmail(e.target.value)} />
            </div>
            <div className="input-wrap">
              <div className="field-label">Contraseña</div>
              <input className="inp" type="password" placeholder="••••••" value={ePass} onChange={e => setEPass(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleEmpleado()} />
            </div>

            <button
              className="btn"
              style={{ background: "#f59e0b", color: "#fff" }}
              onClick={handleEmpleado}
              disabled={busy}
            >
              {busy ? "Verificando…" : "Acceder como personal"}
            </button>

            <p className="auth-switch" style={{ marginTop: 12 }}>
              ¿Eres cliente?{" "}
              <span className="auth-switch-link" onClick={() => setTab("login")}>Inicia sesión aquí</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
