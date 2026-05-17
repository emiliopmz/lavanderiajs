import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
 
/* POST /api/ciclos — activate a machine, deduct from wallet */
export async function POST(req: NextRequest) {
  const client = await pool.connect();
  try {
    const { usuario_id, equipo_id, sucursal_id } = await req.json();
 
    if (!usuario_id || !equipo_id || !sucursal_id) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }
 
    await client.query("BEGIN");
 
    /* Lock equipment and verify it's available */
    const equipoRes = await client.query(
      `SELECT e.id, e.estado, t.precio_ciclo, t.nombre AS tipo_nombre, e.nombre
       FROM equipos e
       JOIN tipos_equipo t ON t.id = e.tipo_id
       WHERE e.id = $1 FOR UPDATE`,
      [equipo_id]
    );
 
    if (equipoRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Equipo no encontrado" }, { status: 404 });
    }
 
    const equipo = equipoRes.rows[0];
    if (equipo.estado !== "disponible") {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: `La máquina no está disponible (estado: ${equipo.estado})` },
        { status: 409 }
      );
    }
 
    const precio = Number(equipo.precio_ciclo);
 
    /* Lock wallet and verify balance */
    const walletRes = await client.query(
      `SELECT m.id, m.saldo FROM monederos m WHERE m.usuario_id = $1 FOR UPDATE`,
      [usuario_id]
    );
 
    if (walletRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Monedero no encontrado" }, { status: 404 });
    }
 
    const { id: monederoId, saldo } = walletRes.rows[0];
    if (Number(saldo) < precio) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: `Saldo insuficiente. Necesitas $${precio}, tienes $${saldo}` },
        { status: 402 }
      );
    }
 
    const saldoDespues = Number(saldo) - precio;
 
    /* Deduct from wallet */
    await client.query(
      `UPDATE monederos SET saldo = $1, actualizado_en = NOW() WHERE id = $2`,
      [saldoDespues, monederoId]
    );
 
    /* Record movement */
    const movTipo = equipo.tipo_nombre.toLowerCase().includes("secadora")
      ? "pago_secado"
      : "pago_lavado";
 
    await client.query(
      `INSERT INTO movimientos_monedero
         (monedero_id, tipo, monto, saldo_antes, saldo_despues, descripcion)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [monederoId, movTipo, -precio, saldo, saldoDespues, `Ciclo en ${equipo.nombre}`]
    );
 
    /* Create ciclo */
    const cicloRes = await client.query(
      `INSERT INTO ciclos (usuario_id, equipo_id, sucursal_id, estado, precio_cobrado)
       VALUES ($1, $2, $3, 'en_curso', $4)
       RETURNING id`,
      [usuario_id, equipo_id, sucursal_id, precio]
    );
 
    /* Mark machine as busy */
    await client.query(
      `UPDATE equipos SET estado = 'ocupada' WHERE id = $1`,
      [equipo_id]
    );
 
    await client.query("COMMIT");
 
    return NextResponse.json({
      ciclo_id: cicloRes.rows[0].id,
      saldo_nuevo: saldoDespues,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  } finally {
    client.release();
  }
}