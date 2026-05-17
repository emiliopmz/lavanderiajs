import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
 
/* GET /api/reservaciones?usuario_id=x  OR  ?equipo_id=x&fecha=YYYY-MM-DD */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const usuarioId = searchParams.get("usuario_id");
  const equipoId  = searchParams.get("equipo_id");
  const fecha     = searchParams.get("fecha");
 
  try {
    const conditions: string[] = ["r.estado NOT IN ('cancelada')"];
    const values: unknown[] = [];
 
    if (usuarioId) {
      conditions.push(`r.usuario_id = $${values.length + 1}`);
      values.push(usuarioId);
    }
    if (equipoId) {
      conditions.push(`r.equipo_id = $${values.length + 1}`);
      values.push(equipoId);
    }
    if (fecha) {
      conditions.push(`r.fecha = $${values.length + 1}`);
      values.push(fecha);
    }
 
    const result = await pool.query(
      `SELECT r.*, e.nombre AS equipo_nombre, u.nombre AS usuario_nombre
       FROM reservaciones r
       JOIN equipos e ON e.id = r.equipo_id
       JOIN usuarios u ON u.id = r.usuario_id
       WHERE ${conditions.join(" AND ")}
       ORDER BY r.fecha, r.hora_inicio`,
      values
    );
 
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  }
}
 
/* POST /api/reservaciones — create a reservation checking availability */
export async function POST(req: NextRequest) {
  const client = await pool.connect();
  try {
    const { usuario_id, equipo_id, sucursal_id, fecha, hora_inicio, hora_fin, notas } =
      await req.json();
 
    if (!usuario_id || !equipo_id || !sucursal_id || !fecha || !hora_inicio || !hora_fin) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }
 
    await client.query("BEGIN");
 
    /* Check no overlapping confirmed/pending reservation for the same machine */
    const conflict = await client.query(
      `SELECT id FROM reservaciones
       WHERE equipo_id = $1
         AND fecha = $2
         AND estado IN ('pendiente','confirmada')
         AND (hora_inicio, hora_fin) OVERLAPS ($3::time, $4::time)`,
      [equipo_id, fecha, hora_inicio, hora_fin]
    );
 
    if ((conflict.rowCount ?? 0) > 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Ese horario ya está reservado para esta máquina" },
        { status: 409 }
      );
    }
 
    /* Get machine price */
    const equipoRes = await client.query(
      `SELECT t.precio_ciclo FROM equipos e JOIN tipos_equipo t ON t.id = e.tipo_id WHERE e.id = $1`,
      [equipo_id]
    );
    const precio = equipoRes.rows[0]?.precio_ciclo ?? 0;
 
    const result = await client.query(
      `INSERT INTO reservaciones
         (usuario_id, equipo_id, sucursal_id, fecha, hora_inicio, hora_fin, precio_reserva, notas, estado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pendiente')
       RETURNING *`,
      [usuario_id, equipo_id, sucursal_id, fecha, hora_inicio, hora_fin, precio, notas ?? null]
    );
 
    await client.query("COMMIT");
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  } finally {
    client.release();
  }
}
 
/* PATCH /api/reservaciones — update status (staff) */
export async function PATCH(req: NextRequest) {
  try {
    const { id, estado } = await req.json();
    const validStates = ["pendiente", "confirmada", "cancelada", "completada", "no_show"];
    if (!validStates.includes(estado)) {
      return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
    }
 
    const result = await pool.query(
      `UPDATE reservaciones SET estado = $1, actualizado_en = NOW()
       WHERE id = $2 RETURNING *`,
      [estado, id]
    );
 
    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Reservación no encontrada" }, { status: 404 });
    }
 
    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  }
}