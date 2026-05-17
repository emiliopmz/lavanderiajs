import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
 
/* GET /api/equipos?sucursal_id=xxx */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sucursalId = searchParams.get("sucursal_id");
 
  try {
    const conditions: string[] = [];
    const values: unknown[] = [];
 
    if (sucursalId) {
      conditions.push(`e.sucursal_id = $${values.length + 1}`);
      values.push(sucursalId);
    }
 
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
 
    const result = await pool.query(
      `SELECT e.id, e.sucursal_id, e.tipo_id, e.nombre, e.numero_serie,
              e.estado, e.notas, e.creado_en,
              t.nombre AS tipo_nombre,
              t.capacidad_kg,
              t.precio_ciclo,
              t.duracion_min,
              /* minutos restantes si está ocupada */
              CASE
                WHEN e.estado = 'ocupada' THEN
                  GREATEST(0, CEIL(
                    EXTRACT(EPOCH FROM (
                      (SELECT c.iniciado_en FROM ciclos c
                       WHERE c.equipo_id = e.id AND c.estado IN ('iniciado','en_curso')
                       ORDER BY c.iniciado_en DESC LIMIT 1)
                      + (t.duracion_min || ' minutes')::interval
                      - NOW()
                    )) / 60
                  ))
                ELSE NULL
              END AS minutos_restantes
       FROM equipos e
       JOIN tipos_equipo t ON t.id = e.tipo_id
       ${where}
       ORDER BY e.nombre`,
      values
    );
 
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Error de servidor" }, { status: 500 });
  }
}