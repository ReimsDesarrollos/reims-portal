-- REIMS Desarrollos · Esquema base
-- Ejecutar en Supabase (SQL Editor) o con `supabase db push`.

create extension if not exists pgcrypto;

-- ───────────────────────── Seguridad ─────────────────────────
create table if not exists perfiles (
  id uuid primary key,               -- = auth.users.id
  email text unique,
  nombre text,
  es_admin boolean not null default false,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists roles (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  descripcion text,
  -- {"compras": {"ver":true,"crear":true,"editar":false,"eliminar":false}, ...}
  permisos jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists perfil_roles (
  perfil_id uuid not null references perfiles(id) on delete cascade,
  rol_id uuid not null references roles(id) on delete cascade,
  primary key (perfil_id, rol_id)
);

-- ───────────────────────── Configuración ─────────────────────────
create table if not exists razones_sociales (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  cuit text,
  condicion_iva text,
  domicilio text,
  punto_venta int,
  created_at timestamptz not null default now()
);

create table if not exists proyectos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  tipo text not null default 'desarrollo',          -- desarrollo | construccion | inmobiliaria
  razon_social_id uuid references razones_sociales(id),
  moneda text not null default 'ARS',
  tipo_cambio numeric(14,4),
  pais text default 'Argentina',
  provincia text,
  ciudad text,
  direccion text,
  fecha_inicio date,
  fecha_fin date,
  tipo_construccion text,
  modalidad_ajuste text,                             -- CAC, UVA, fijo...
  superficie_m2 numeric(14,2),
  estado text not null default 'activo',
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists proyecto_miembros (
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  perfil_id uuid not null references perfiles(id) on delete cascade,
  primary key (proyecto_id, perfil_id)
);

create table if not exists centros_costo (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  codigo text,
  nombre text not null,
  created_at timestamptz not null default now()
);

create table if not exists rubros (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,  -- null = plantilla
  codigo text,
  nombre text not null,
  tipo text not null default 'egreso',               -- egreso | ingreso
  created_at timestamptz not null default now()
);

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  rubro_id uuid references rubros(id) on delete set null,
  codigo text,
  nombre text not null,
  unidad text,
  created_at timestamptz not null default now()
);

create table if not exists indices (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,                               -- CAC, UVA, Dólar MEP...
  periodo date not null,
  valor numeric(18,6) not null,
  created_at timestamptz not null default now()
);

create table if not exists talonarios (
  id uuid primary key default gen_random_uuid(),
  razon_social_id uuid references razones_sociales(id),
  tipo_comprobante text not null,
  punto_venta int,
  proximo_numero int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists plantillas_email (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  asunto text,
  cuerpo text,
  created_at timestamptz not null default now()
);

create table if not exists cuentas_contables (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  tipo text not null,                                 -- activo | pasivo | patrimonio | ingreso | egreso
  imputable boolean not null default true,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Terceros ─────────────────────────
create table if not exists proveedores (
  id uuid primary key default gen_random_uuid(),
  razon_social text not null,
  cuit text,
  condicion_iva text,
  rubro text,
  email text,
  telefono text,
  direccion text,
  cbu text,
  contacto text,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  documento text,
  condicion_iva text,
  email text,
  telefono text,
  direccion text,
  created_at timestamptz not null default now()
);

create table if not exists inversores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  documento text,
  email text,
  telefono text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Compras ─────────────────────────
create table if not exists ordenes_pedido (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  numero serial,
  fecha date not null default current_date,
  solicitante text,
  descripcion text,
  estado text not null default 'pendiente',           -- pendiente | aprobada | rechazada | comprada
  created_at timestamptz not null default now()
);

create table if not exists ordenes_pedido_items (
  id uuid primary key default gen_random_uuid(),
  orden_pedido_id uuid not null references ordenes_pedido(id) on delete cascade,
  item_id uuid references items(id),
  descripcion text,
  cantidad numeric(14,2) not null default 1,
  unidad text
);

create table if not exists listas_precios (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  proveedor_id uuid references proveedores(id),
  nombre text not null,
  vigencia_desde date,
  vigencia_hasta date,
  moneda text not null default 'ARS',
  created_at timestamptz not null default now()
);

create table if not exists listas_precios_items (
  id uuid primary key default gen_random_uuid(),
  lista_precios_id uuid not null references listas_precios(id) on delete cascade,
  item_id uuid references items(id),
  descripcion text,
  unidad text,
  precio numeric(18,2) not null default 0
);

create table if not exists ordenes_compra (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  numero serial,
  proveedor_id uuid not null references proveedores(id),
  orden_pedido_id uuid references ordenes_pedido(id),
  fecha date not null default current_date,
  moneda text not null default 'ARS',
  condicion_pago text,
  rubro_id uuid references rubros(id),
  centro_costo_id uuid references centros_costo(id),
  total numeric(18,2) not null default 0,
  estado text not null default 'borrador',            -- borrador | pendiente_aprobacion | aprobada | rechazada | cerrada
  observaciones text,
  created_at timestamptz not null default now()
);

create table if not exists ordenes_compra_items (
  id uuid primary key default gen_random_uuid(),
  orden_compra_id uuid not null references ordenes_compra(id) on delete cascade,
  item_id uuid references items(id),
  descripcion text,
  cantidad numeric(14,2) not null default 1,
  unidad text,
  precio_unitario numeric(18,2) not null default 0,
  subtotal numeric(18,2) generated always as (cantidad * precio_unitario) stored
);

create table if not exists contratos (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  tipo text not null default 'proveedor',              -- proveedor | cliente
  proveedor_id uuid references proveedores(id),
  cliente_id uuid references clientes(id),
  numero text,
  objeto text not null,
  fecha date not null default current_date,
  moneda text not null default 'ARS',
  monto numeric(18,2) not null default 0,
  indice_ajuste text,
  anticipo_pct numeric(6,2),
  fondo_reparo_pct numeric(6,2),
  estado text not null default 'vigente',
  created_at timestamptz not null default now()
);

create table if not exists contratos_adicionales (
  id uuid primary key default gen_random_uuid(),
  contrato_id uuid not null references contratos(id) on delete cascade,
  tipo text not null default 'adicional',             -- adicional | economia
  descripcion text,
  monto numeric(18,2) not null default 0,
  fecha date not null default current_date
);

create table if not exists certificados_avance (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  contrato_id uuid not null references contratos(id) on delete cascade,
  numero int,
  periodo date not null,
  avance_pct numeric(6,2) not null default 0,
  monto numeric(18,2) not null default 0,
  estado text not null default 'pendiente_aprobacion',
  created_at timestamptz not null default now()
);

-- ───────────────────────── Proveedores: documentos y pagos ─────────────────────────
create table if not exists documentos_proveedor (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  proveedor_id uuid not null references proveedores(id),
  tipo text not null default 'factura',               -- factura | nota_credito | nota_debito | remito | certificado
  letra text,
  numero text,
  fecha date not null default current_date,
  vencimiento date,
  orden_compra_id uuid references ordenes_compra(id),
  rubro_id uuid references rubros(id),
  centro_costo_id uuid references centros_costo(id),
  moneda text not null default 'ARS',
  neto numeric(18,2) not null default 0,
  iva numeric(18,2) not null default 0,
  percepciones numeric(18,2) not null default 0,
  total numeric(18,2) not null default 0,
  estado text not null default 'pendiente',           -- pendiente | parcial | pagado | anulado
  archivo_url text,
  created_at timestamptz not null default now()
);

create table if not exists cuentas_tesoreria (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  tipo text not null default 'banco',                  -- caja | banco | tarjeta
  razon_social_id uuid references razones_sociales(id),
  banco text,
  numero text,
  cbu text,
  moneda text not null default 'ARS',
  saldo_inicial numeric(18,2) not null default 0,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists ordenes_pago (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  numero serial,
  proveedor_id uuid not null references proveedores(id),
  fecha date not null default current_date,
  moneda text not null default 'ARS',
  total numeric(18,2) not null default 0,
  estado text not null default 'pendiente_aprobacion', -- pendiente_aprobacion | aprobada | pagada | rechazada
  observaciones text,
  created_at timestamptz not null default now()
);

create table if not exists ordenes_pago_documentos (
  id uuid primary key default gen_random_uuid(),
  orden_pago_id uuid not null references ordenes_pago(id) on delete cascade,
  documento_id uuid not null references documentos_proveedor(id),
  monto numeric(18,2) not null default 0
);

create table if not exists pagos_proveedor (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  proveedor_id uuid not null references proveedores(id),
  orden_pago_id uuid references ordenes_pago(id),
  fecha date not null default current_date,
  medio text not null default 'transferencia',         -- transferencia | efectivo | cheque | echeq | tarjeta
  cuenta_tesoreria_id uuid references cuentas_tesoreria(id),
  moneda text not null default 'ARS',
  monto numeric(18,2) not null default 0,
  retenciones numeric(18,2) not null default 0,
  es_a_cuenta boolean not null default false,
  referencia text,
  created_at timestamptz not null default now()
);

create table if not exists retenciones (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  sujeto text not null default 'proveedor',           -- proveedor (practicada) | cliente (sufrida)
  proveedor_id uuid references proveedores(id),
  cliente_id uuid references clientes(id),
  pago_id uuid references pagos_proveedor(id) on delete cascade,
  impuesto text not null,                             -- Ganancias | IVA | IIBB | SUSS
  numero_certificado text,
  fecha date not null default current_date,
  base_imponible numeric(18,2) not null default 0,
  monto numeric(18,2) not null default 0,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Gestión de obra ─────────────────────────
create table if not exists presupuesto_partidas (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  rubro_id uuid references rubros(id),
  item_id uuid references items(id),
  descripcion text not null,
  unidad text,
  cantidad numeric(14,2) not null default 0,
  precio_unitario numeric(18,2) not null default 0,
  total numeric(18,2) generated always as (cantidad * precio_unitario) stored,
  es_base0 boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists cronograma_tareas (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  rubro_id uuid references rubros(id),
  nombre text not null,
  inicio date not null,
  fin date not null,
  avance_pct numeric(6,2) not null default 0,
  depende_de uuid references cronograma_tareas(id) on delete set null,
  responsable text,
  orden int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists almacenes (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  nombre text not null,
  ubicacion text,
  created_at timestamptz not null default now()
);

create table if not exists stock_movimientos (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  almacen_id uuid not null references almacenes(id) on delete cascade,
  item_id uuid not null references items(id),
  tipo text not null default 'ingreso',               -- ingreso | egreso | ajuste
  cantidad numeric(14,2) not null,
  fecha date not null default current_date,
  referencia text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Tareas y comercial ─────────────────────────
create table if not exists tareas (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  titulo text not null,
  descripcion text,
  responsable text,
  prioridad text not null default 'media',
  estado text not null default 'pendiente',           -- pendiente | en_curso | hecha
  vencimiento date,
  created_at timestamptz not null default now()
);

create table if not exists eventos (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  titulo text not null,
  fecha date not null,
  hora text,
  descripcion text,
  created_at timestamptz not null default now()
);

create table if not exists unidades (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  codigo text not null,                               -- ej. 3B
  tipo text not null default 'departamento',          -- departamento | cochera | local | oficina | baulera
  piso text,
  ambientes int,
  m2_cubiertos numeric(10,2),
  m2_totales numeric(10,2),
  moneda text not null default 'USD',
  precio_lista numeric(18,2),
  estado text not null default 'disponible',          -- disponible | reservada | vendida | alquilada
  cliente_id uuid references clientes(id),
  created_at timestamptz not null default now()
);

create table if not exists prospectos (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  modulo text not null default 'desarrollo',          -- desarrollo | inmobiliaria
  nombre text not null,
  email text,
  telefono text,
  origen text,
  unidad_interes_id uuid references unidades(id),
  responsable text,
  prioridad text not null default 'media',
  etapa text not null default 'nuevo',                -- nuevo | contactado | visita | propuesta | ganado | perdido
  notas text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Clientes ─────────────────────────
create table if not exists ventas (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  cliente_id uuid not null references clientes(id),
  unidad_id uuid references unidades(id),
  fecha date not null default current_date,
  moneda text not null default 'USD',
  precio_total numeric(18,2) not null default 0,
  anticipo numeric(18,2) not null default 0,
  cuotas int not null default 0,
  indice_ajuste text,
  condiciones text,
  created_at timestamptz not null default now()
);

create table if not exists cuotas_cliente (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  venta_id uuid not null references ventas(id) on delete cascade,
  numero int not null,
  vencimiento date not null,
  moneda text not null default 'USD',
  monto numeric(18,2) not null default 0,
  ajuste numeric(18,2) not null default 0,
  bonificacion numeric(18,2) not null default 0,
  estado text not null default 'pendiente'            -- pendiente | pagada | vencida
);

create table if not exists facturas_cliente (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  cliente_id uuid not null references clientes(id),
  razon_social_id uuid references razones_sociales(id),
  tipo text not null default 'factura',               -- factura | nota_credito | nota_debito
  letra text,
  punto_venta int,
  numero text,
  fecha date not null default current_date,
  moneda text not null default 'ARS',
  neto numeric(18,2) not null default 0,
  iva numeric(18,2) not null default 0,
  total numeric(18,2) not null default 0,
  cae text,
  cae_vencimiento date,
  created_at timestamptz not null default now()
);

create table if not exists cobranzas (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  cliente_id uuid not null references clientes(id),
  cuota_id uuid references cuotas_cliente(id),
  fecha date not null default current_date,
  medio text not null default 'transferencia',
  cuenta_tesoreria_id uuid references cuentas_tesoreria(id),
  moneda text not null default 'ARS',
  monto numeric(18,2) not null default 0,
  tipo_cambio numeric(14,4),
  referencia text,
  created_at timestamptz not null default now()
);

create table if not exists envios_cliente (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  cliente_id uuid not null references clientes(id),
  plantilla_id uuid references plantillas_email(id),
  asunto text,
  estado text not null default 'pendiente',           -- pendiente | enviado | error
  enviado_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Inversores ─────────────────────────
create table if not exists movimientos_inversor (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  inversor_id uuid not null references inversores(id),
  tipo text not null default 'aporte',                -- aporte | retiro
  fecha date not null default current_date,
  moneda text not null default 'USD',
  monto numeric(18,2) not null default 0,
  cuenta_tesoreria_id uuid references cuentas_tesoreria(id),
  participacion_pct numeric(6,3),
  referencia text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Tesorería ─────────────────────────
create table if not exists movimientos_tesoreria (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete set null,
  cuenta_id uuid not null references cuentas_tesoreria(id),
  fecha date not null default current_date,
  tipo text not null default 'egreso',                -- ingreso | egreso
  concepto text not null,
  rubro_id uuid references rubros(id),
  moneda text not null default 'ARS',
  monto numeric(18,2) not null,
  tipo_cambio numeric(14,4),
  transferencia_id uuid,                              -- agrupa los dos lados de una transferencia/cambio
  origen text,                                        -- manual | pago | cobranza | inversor
  origen_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists cheques (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete set null,
  tipo text not null default 'recibido',              -- recibido | emitido
  es_echeq boolean not null default false,
  banco text,
  numero text not null,
  librador text,
  fecha_emision date,
  fecha_pago date not null,
  monto numeric(18,2) not null,
  estado text not null default 'en_cartera',          -- en_cartera | depositado | endosado | entregado | debitado | rechazado
  cuenta_id uuid references cuentas_tesoreria(id),
  created_at timestamptz not null default now()
);

-- ───────────────────────── Contabilidad ─────────────────────────
create table if not exists asientos (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete set null,
  numero serial,
  fecha date not null default current_date,
  descripcion text not null,
  origen text not null default 'manual',
  created_at timestamptz not null default now()
);

create table if not exists asiento_lineas (
  id uuid primary key default gen_random_uuid(),
  asiento_id uuid not null references asientos(id) on delete cascade,
  cuenta_id uuid not null references cuentas_contables(id),
  centro_costo_id uuid references centros_costo(id),
  debe numeric(18,2) not null default 0,
  haber numeric(18,2) not null default 0,
  detalle text
);

-- ───────────────────────── Cashflow y aprobaciones ─────────────────────────
create table if not exists cashflow_proyectado (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references proyectos(id) on delete cascade,
  rubro_id uuid references rubros(id),
  concepto text,
  tipo text not null default 'egreso',
  mes date not null,                                  -- primer día del mes
  moneda text not null default 'ARS',
  monto numeric(18,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists aprobacion_reglas (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  documento text not null,                            -- ordenes_compra | ordenes_pago | certificados_avance | ordenes_pedido
  monto_desde numeric(18,2) not null default 0,
  rol_id uuid references roles(id),
  orden int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists aprobaciones (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  documento text not null,
  documento_id uuid not null,
  estado text not null default 'aprobado',            -- aprobado | rechazado
  comentario text,
  perfil_id uuid references perfiles(id),
  created_at timestamptz not null default now()
);

-- ───────────────────────── Inmobiliaria y bienes de uso ─────────────────────────
create table if not exists operaciones_inmobiliarias (
  id uuid primary key default gen_random_uuid(),
  oficina text,
  agente text,
  tipo text not null default 'venta',                 -- venta | alquiler
  propiedad text not null,
  cliente text,
  fecha date not null default current_date,
  moneda text not null default 'USD',
  monto numeric(18,2) not null default 0,
  comision_pct numeric(6,2),
  comision_monto numeric(18,2),
  estado text not null default 'en_curso',            -- en_curso | cerrada | caida
  created_at timestamptz not null default now()
);

create table if not exists liquidaciones (
  id uuid primary key default gen_random_uuid(),
  operacion_id uuid not null references operaciones_inmobiliarias(id) on delete cascade,
  fecha date not null default current_date,
  beneficiario text not null,
  forma_pago text,
  moneda text not null default 'USD',
  monto numeric(18,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists bienes_uso (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  categoria text,
  fecha_alta date,
  valor_origen numeric(18,2),
  vida_util_anios int,
  ubicacion text,
  proyecto_id uuid references proyectos(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists dashboards (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  nombre text not null,
  config jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Vistas ─────────────────────────
-- Cuenta corriente de proveedores: debe = documentos, haber = pagos
create or replace view cc_proveedores with (security_invoker = true) as
select d.proyecto_id, d.proveedor_id, d.fecha, 'documento'::text as origen, d.id as origen_id,
       d.tipo || coalesce(' ' || d.letra, '') || coalesce(' ' || d.numero, '') as detalle,
       case when d.tipo = 'nota_credito' then 0 else d.total end as debe,
       case when d.tipo = 'nota_credito' then d.total else 0 end as haber, d.moneda
from documentos_proveedor d where d.tipo <> 'remito' and d.estado <> 'anulado'
union all
select p.proyecto_id, p.proveedor_id, p.fecha, 'pago', p.id,
       'Pago ' || p.medio || coalesce(' ' || p.referencia, ''), 0, p.monto + p.retenciones, p.moneda
from pagos_proveedor p;

-- Cuenta corriente de clientes: debe = cuotas, haber = cobranzas
create or replace view cc_clientes with (security_invoker = true) as
select c.proyecto_id, v.cliente_id, c.vencimiento as fecha, 'cuota'::text as origen, c.id as origen_id,
       'Cuota ' || c.numero as detalle, c.monto + c.ajuste - c.bonificacion as debe, 0::numeric as haber, c.moneda
from cuotas_cliente c join ventas v on v.id = c.venta_id
union all
select v.proyecto_id, v.cliente_id, v.fecha, 'anticipo', v.id, 'Anticipo', v.anticipo, 0, v.moneda
from ventas v where v.anticipo > 0
union all
select b.proyecto_id, b.cliente_id, b.fecha, 'cobranza', b.id,
       'Cobranza ' || b.medio || coalesce(' ' || b.referencia, ''), 0, b.monto, b.moneda
from cobranzas b;

create or replace view cc_inversores with (security_invoker = true) as
select proyecto_id, inversor_id, fecha, tipo as origen, id as origen_id,
       initcap(tipo) || coalesce(' ' || referencia, '') as detalle,
       case when tipo = 'retiro' then monto else 0 end as debe,
       case when tipo = 'aporte' then monto else 0 end as haber, moneda
from movimientos_inversor;

create or replace view saldos_tesoreria with (security_invoker = true) as
select c.id as cuenta_id, c.nombre, c.tipo, c.moneda, c.razon_social_id,
       c.saldo_inicial + coalesce(sum(case when m.tipo = 'ingreso' then m.monto else -m.monto end), 0) as saldo
from cuentas_tesoreria c left join movimientos_tesoreria m on m.cuenta_id = c.id
group by c.id;

create or replace view mayor_contable with (security_invoker = true) as
select a.proyecto_id, a.fecha, a.numero, a.descripcion, l.cuenta_id, cc.codigo, cc.nombre as cuenta, cc.tipo,
       l.debe, l.haber, l.detalle
from asiento_lineas l join asientos a on a.id = l.asiento_id join cuentas_contables cc on cc.id = l.cuenta_id;

create or replace view cashflow_real with (security_invoker = true) as
select proyecto_id, rubro_id, date_trunc('month', fecha)::date as mes, moneda,
       sum(case when tipo = 'ingreso' then monto else 0 end) as ingresos,
       sum(case when tipo = 'egreso' then monto else 0 end) as egresos
from movimientos_tesoreria group by 1, 2, 3, 4;

create or replace view stock_existencias with (security_invoker = true) as
select almacen_id, item_id, sum(case when tipo = 'egreso' then -cantidad else cantidad end) as cantidad
from stock_movimientos group by 1, 2;
