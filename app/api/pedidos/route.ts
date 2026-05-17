import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
 
/* GET /api/pedidos?usuario_id=x  OR  all (staff) */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const usuarioId = searchParams.get("usuario_id");
  const estado    = searchParams.get("estado");
 
  try {
    const conditions: string[] = [];
    const values: unknown[] = [];
 
    if (usuarioId) {
      conditions.push(`p.usuario_id = $${values.length + 1}`);
      values.push(usuarioId);
    }
    if (estado) {
      conditions.push(`p.estado = $${values.length + 1}`);
      values.push(estado);
    }
 
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
 
    const result = await pool.query(
      `SELECT p.*, u.nombre AS usuario_nombre
       FROM pedidos p
       JOIN usuarios u ON u.id = p.usuario_id
       ${where}
       ORDER BY p.creado_en DESC
       LIMIT 100`,
      values
    );
 
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  }
}
 
/* POST /api/pedidos — create order and deduct wallet */
export async function POST(req: NextRequest) {
  const client = await pool.connect();
  try {
    const {
      usuario_id, sucursal_id, direccion_texto,
      kilos_estimados, notas_cliente,
    } = await req.json();
 
    if (!usuario_id || !direccion_texto || !kilos_estimados) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }
 
    await client.query("BEGIN");
 
    /* Price: $12/kg */
    const precioKg = 12;
    const total = Number(kilos_estimados) * precioKg;
 
    /* Lock wallet */
    const walletRes = await client.query(
      `SELECT id, saldo FROM monederos WHERE usuario_id = $1 FOR UPDATE`,
      [usuario_id]
    );
    if (walletRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Monedero no encontrado" }, { status: 404 });
    }
    const { id: monederoId, saldo } = walletRes.rows[0];
 
    if (Number(saldo) < total) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: `Saldo insuficiente ($${saldo}). El pedido cuesta $${total}` },
        { status: 402 }
      );
    }
 
    const saldoDespues = Number(saldo) - total;
 
    /* Deduct */
    await client.query(
      `UPDATE monederos SET saldo = $1, actualizado_en = NOW() WHERE id = $2`,
      [saldoDespues, monederoId]
    );
 
    await client.query(
      `INSERT INTO movimientos_monedero
         (monedero_id, tipo, monto, saldo_antes, saldo_despues, descripcion)
       VALUES ($1, 'pago_pedido', $2, $3, $4, $5)`,
      [monederoId, -total, saldo, saldoDespues, `Pedido domicilio — ${kilos_estimados}kg`]
    );
 
    /* Create order */
    const pedidoRes = await client.query(
      `INSERT INTO pedidos
         (usuario_id, sucursal_id, direccion_texto, kilos_estimados, subtotal, total, estado, notas_cliente)
       VALUES ($1, $2, $3, $4, $5, $5, 'pendiente', $6)
       RETURNING *`,
      [usuario_id, sucursal_id ?? null, direccion_texto, kilos_estimados, total, notas_cliente ?? null]
    );
 
    /* Initial tracking */
    await client.query(
      `INSERT INTO pedido_seguimiento (pedido_id, estado, descripcion)
       VALUES ($1, 'pendiente', 'Pedido recibido, en espera de confirmación')`,
      [pedidoRes.rows[0].id]
    );
 
    await client.query("COMMIT");
    return NextResponse.json({ ...pedidoRes.rows[0], saldo_nuevo: saldoDespues }, { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  } finally {
    client.release();
  }
}
 
/* PATCH /api/pedidos — update status (staff) */
export async function PATCH(req: NextRequest) {
  try {
    const { id, estado, notas_internas, kilos_reales } = await req.json();
 
    const validStates = [
      "pendiente","confirmado","recolectado","en_proceso","listo","en_camino","entregado","cancelado"
    ];
    if (!validStates.includes(estado)) {
      return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
    }
 
    const result = await pool.query(
      `UPDATE pedidos
       SET estado = $1,
           notas_internas = COALESCE($2, notas_internas),
           kilos_reales   = COALESCE($3, kilos_reales),
           actualizado_en = NOW()
       WHERE id = $4
       RETURNING *`,
      [estado, notas_internas ?? null, kilos_reales ?? null, id]
    );
 
    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }
 
    /* Append tracking */
    await pool.query(
      `INSERT INTO pedido_seguimiento (pedido_id, estado, descripcion)
       VALUES ($1, $2, $3)`,
      [id, estado, notas_internas ?? `Estado actualizado a: ${estado}`]
    );
 
    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  }
}