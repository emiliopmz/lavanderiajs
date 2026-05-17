import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
 
export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
 
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email y contraseña son requeridos" },
        { status: 400 }
      );
    }
 
    /* Fetch user — password_hash stored as plain text in the seed (update with bcrypt for prod) */
    const userRes = await pool.query(
      `SELECT id, nombre, email, telefono, rol, activo, avatar_url, password_hash
       FROM usuarios
       WHERE email = $1`,
      [email.toLowerCase().trim()]
    );
 
    if (userRes.rowCount === 0) {
      return NextResponse.json(
        { error: "Correo o contraseña incorrectos" },
        { status: 401 }
      );
    }
 
    const user = userRes.rows[0];
 
    if (!user.activo) {
      return NextResponse.json(
        { error: "Cuenta desactivada. Contacta a soporte." },
        { status: 403 }
      );
    }
 
    /* Simple comparison — swap for bcrypt.compare in production */
    if (user.password_hash !== password) {
      return NextResponse.json(
        { error: "Correo o contraseña incorrectos" },
        { status: 401 }
      );
    }
 
    /* Fetch wallet balance */
    const walletRes = await pool.query(
      `SELECT saldo FROM monederos WHERE usuario_id = $1`,
      [user.id]
    );
    const saldo = walletRes.rows[0]?.saldo ?? 0;
 
    /* Strip sensitive fields */
    const { password_hash, ...safeUser } = user;
 
    return NextResponse.json({ usuario: safeUser, saldo: Number(saldo) });
  } catch (error) {
    console.error("[POST /api/sesiones]", error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  }
}