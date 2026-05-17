import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
 
/* GET /api/monedero/[usuarioId] */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ usuarioId: string }> }
) {
  const { usuarioId } = await params;
  try {
    const walletRes = await pool.query(
      `SELECT m.id, m.saldo,
              COALESCE(
                json_agg(
                  mv ORDER BY mv.creado_en DESC
                ) FILTER (WHERE mv.id IS NOT NULL),
                '[]'
              ) AS movimientos
       FROM monederos m
       LEFT JOIN movimientos_monedero mv ON mv.monedero_id = m.id
       WHERE m.usuario_id = $1
       GROUP BY m.id`,
      [usuarioId]
    );
 
    if (walletRes.rowCount === 0) {
      return NextResponse.json({ error: "Monedero no encontrado" }, { status: 404 });
    }
 
    const row = walletRes.rows[0];
    return NextResponse.json({ saldo: Number(row.saldo), movimientos: row.movimientos });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  }
}
 
/* POST /api/monedero/[usuarioId] — recargar */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ usuarioId: string }> }
) {
  const { usuarioId } = await params;
  const client = await pool.connect();
  try {
    const { monto, metodo_pago } = await req.json();
    if (!monto || monto <= 0) {
      return NextResponse.json({ error: "Monto inválido" }, { status: 400 });
    }
 
    await client.query("BEGIN");
 
    /* Lock wallet row */
    const walletRes = await client.query(
      `SELECT id, saldo FROM monederos WHERE usuario_id = $1 FOR UPDATE`,
      [usuarioId]
    );
    if (walletRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Monedero no encontrado" }, { status: 404 });
    }
 
    const { id: monederoId, saldo: saldoAntes } = walletRes.rows[0];
    const saldoDespues = Number(saldoAntes) + Number(monto);
 
    await client.query(
      `UPDATE monederos SET saldo = $1, actualizado_en = NOW() WHERE id = $2`,
      [saldoDespues, monederoId]
    );
 
    await client.query(
      `INSERT INTO movimientos_monedero (monedero_id, tipo, monto, saldo_antes, saldo_despues, descripcion)
       VALUES ($1, 'recarga', $2, $3, $4, $5)`,
      [monederoId, monto, saldoAntes, saldoDespues, `Recarga vía ${metodo_pago}`]
    );
 
    await client.query(
      `INSERT INTO recargas (monedero_id, monto, metodo_pago, estado, completada_en)
       VALUES ($1, $2, $3, 'completada', NOW())`,
      [monederoId, monto, metodo_pago || "tarjeta"]
    );
 
    await client.query("COMMIT");
    return NextResponse.json({ saldo: saldoDespues });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  } finally {
    client.release();
  }
}
 