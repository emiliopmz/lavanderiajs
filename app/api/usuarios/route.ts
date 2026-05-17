import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
 
/* GET /api/usuarios — lista todos (admin only in real app) */
export async function GET() {
  try {
    const result = await pool.query(
      `SELECT u.id, u.nombre, u.email, u.rol, u.activo,
              COALESCE(m.saldo, 0) AS saldo
       FROM usuarios u
       LEFT JOIN monederos m ON m.usuario_id = u.id
       ORDER BY u.creado_en DESC`
    );
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  }
}
 
/* POST /api/usuarios — registro */
export async function POST(req: NextRequest) {
  try {
    const { nombre, email, password, telefono } = await req.json();
 
    if (!nombre || !email || !password) {
      return NextResponse.json(
        { error: "Nombre, email y contraseña son requeridos" },
        { status: 400 }
      );
    }
 
    /* Check duplicate */
    const exists = await pool.query(
      `SELECT id FROM usuarios WHERE email = $1`,
      [email.toLowerCase().trim()]
    );
    if ((exists.rowCount ?? 0) > 0) {
      return NextResponse.json(
        { error: "El correo ya está registrado" },
        { status: 409 }
      );
    }
 
    const result = await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash, telefono, rol)
       VALUES ($1, $2, $3, $4, 'cliente')
       RETURNING id, nombre, email, rol, activo`,
      [nombre.trim(), email.toLowerCase().trim(), password, telefono ?? null]
    );
 
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  }
}