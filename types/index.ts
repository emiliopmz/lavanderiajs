/* ─── Auth ─── */
export type Rol = "cliente" | "operador" | "admin";

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  telefono?: string;
  rol: Rol;
  activo: boolean;
  avatar_url?: string;
}

export interface Sesion {
  usuario: Usuario;
  saldo: number;
}

/* ─── Monedero ─── */
export interface MovimientoMonedero {
  id: string;
  tipo: string;
  monto: number;
  saldo_antes: number;
  saldo_despues: number;
  descripcion?: string;
  creado_en: string;
}

/* ─── Equipos ─── */
export type EstadoEquipo = "disponible" | "ocupada" | "mantenimiento" | "inactiva";

export interface TipoEquipo {
  id: number;
  nombre: string;
  capacidad_kg: number;
  precio_ciclo: number;
  duracion_min: number;
}

export interface Equipo {
  id: string;
  sucursal_id: string;
  tipo_id: number;
  nombre: string;
  numero_serie?: string;
  estado: EstadoEquipo;
  notas?: string;
  /* joins */
  tipo_nombre?: string;
  capacidad_kg?: number;
  precio_ciclo?: number;
  duracion_min?: number;
}

/* ─── Reservaciones ─── */
export type EstadoReserva =
  | "pendiente"
  | "confirmada"
  | "cancelada"
  | "completada"
  | "no_show";

export interface Reservacion {
  id: string;
  usuario_id: string;
  equipo_id: string;
  sucursal_id: string;
  fecha: string;       // ISO date YYYY-MM-DD
  hora_inicio: string; // HH:MM
  hora_fin: string;    // HH:MM
  estado: EstadoReserva;
  precio_reserva: number;
  notas?: string;
  creado_en: string;
  /* joins */
  equipo_nombre?: string;
  usuario_nombre?: string;
}

/* ─── Ciclos ─── */
export type EstadoCiclo = "iniciado" | "en_curso" | "finalizado" | "cancelado";

export interface Ciclo {
  id: string;
  usuario_id: string;
  equipo_id: string;
  sucursal_id: string;
  estado: EstadoCiclo;
  precio_cobrado: number;
  iniciado_en: string;
  finalizado_en?: string;
  notas?: string;
}

/* ─── Pedidos ─── */
export type EstadoPedido =
  | "pendiente"
  | "confirmado"
  | "recolectado"
  | "en_proceso"
  | "listo"
  | "en_camino"
  | "entregado"
  | "cancelado";

export interface PedidoItem {
  id: string;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface PedidoSeguimiento {
  id: string;
  estado: string;
  descripcion?: string;
  registrado_en: string;
}

export interface Pedido {
  id: string;
  usuario_id: string;
  sucursal_id?: string;
  direccion_id?: string;
  direccion_texto?: string;
  kilos_estimados?: number;
  kilos_reales?: number;
  subtotal?: number;
  descuento: number;
  total?: number;
  estado: EstadoPedido;
  recoleccion_en?: string;
  entrega_en?: string;
  notas_cliente?: string;
  notas_internas?: string;
  calificacion?: number;
  creado_en: string;
  actualizado_en: string;
  /* joins */
  usuario_nombre?: string;
  items?: PedidoItem[];
  seguimiento?: PedidoSeguimiento[];
}

/* ─── Sucursales ─── */
export interface Sucursal {
  id: string;
  nombre: string;
  direccion: string;
  ciudad?: string;
  telefono?: string;
  activa: boolean;
}
