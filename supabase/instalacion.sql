-- REIMS Desarrollos · Instalación completa (las 3 migraciones juntas). Pegar entero en Supabase → SQL Editor → Run.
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
-- REIMS Desarrollos · Permisos, RLS y datos iniciales

-- Alta automática de perfil al registrarse un usuario. El primer usuario es administrador.
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, email, nombre, es_admin)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)),
          not exists (select 1 from perfiles));
  return new;
end $$;

do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'auth') then
    execute 'drop trigger if exists on_auth_user_created on auth.users';
    execute 'create trigger on_auth_user_created after insert on auth.users for each row execute function public.crear_perfil()';
    -- Al borrar un usuario de Supabase Auth se borra su perfil
    if not exists (select 1 from pg_constraint where conname = 'perfiles_id_auth_fk') then
      execute 'alter table perfiles add constraint perfiles_id_auth_fk foreign key (id) references auth.users(id) on delete cascade';
    end if;
  end if;
end $$;

-- auth.uid() existe en Supabase; para pruebas locales se define un reemplazo.
do $$ begin
  if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'auth' and p.proname = 'uid') then
    execute 'create schema if not exists auth';
    execute $f$create function auth.uid() returns uuid language sql stable as
      $b$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $b$ $f$;
  end if;
end $$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select es_admin and activo from perfiles where id = auth.uid()), false)
$$;

create or replace function public.tiene_permiso(modulo text, accion text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_admin() or exists (
    select 1 from perfil_roles pr
    join roles r on r.id = pr.rol_id
    join perfiles p on p.id = pr.perfil_id and p.activo
    where pr.perfil_id = auth.uid()
      and coalesce((r.permisos -> modulo ->> accion)::boolean, false)
  )
$$;

create or replace function public.ve_proyecto(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select pid is null or public.es_admin()
      or exists (select 1 from proyecto_miembros where proyecto_id = pid and perfil_id = auth.uid())
$$;

-- Aplica políticas RLS por módulo. Las tablas con proyecto_id además exigen acceso al proyecto.
create or replace function public.aplicar_rls(tabla text, modulo text) returns void
language plpgsql as $$
declare
  tiene_proyecto boolean;
  filtro text;
begin
  select exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = tabla and column_name = 'proyecto_id')
    into tiene_proyecto;
  filtro := case when tiene_proyecto then ' and public.ve_proyecto(proyecto_id)'
                 when tabla = 'proyectos' then ' and public.ve_proyecto(id)' else '' end;
  execute format('alter table %I enable row level security', tabla);
  execute format('drop policy if exists ver on %I', tabla);
  execute format('drop policy if exists crear on %I', tabla);
  execute format('drop policy if exists editar on %I', tabla);
  execute format('drop policy if exists eliminar on %I', tabla);
  execute format('create policy ver on %I for select to authenticated using (public.tiene_permiso(%L, ''ver'')%s)', tabla, modulo, filtro);
  execute format('create policy crear on %I for insert to authenticated with check (public.tiene_permiso(%L, ''crear'')%s)', tabla, modulo, filtro);
  execute format('create policy editar on %I for update to authenticated using (public.tiene_permiso(%L, ''editar'')%s)', tabla, modulo, filtro);
  execute format('create policy eliminar on %I for delete to authenticated using (public.tiene_permiso(%L, ''eliminar'')%s)', tabla, modulo, filtro);
end $$;

-- Tablas hijas (ítems de un documento) heredan el permiso del módulo, sin filtro de proyecto propio.
select public.aplicar_rls(t, m) from (values
  ('roles', 'usuarios'), ('perfil_roles', 'usuarios'), ('proyecto_miembros', 'usuarios'),
  ('razones_sociales', 'configuracion'), ('indices', 'configuracion'), ('talonarios', 'configuracion'),
  ('plantillas_email', 'configuracion'), ('cuentas_contables', 'contabilidad'),
  ('proyectos', 'proyectos'), ('centros_costo', 'proyectos'), ('rubros', 'proyectos'), ('items', 'proyectos'),
  ('proveedores', 'proveedores'), ('clientes', 'clientes'), ('inversores', 'inversores'),
  ('ordenes_pedido', 'compras'), ('ordenes_pedido_items', 'compras'),
  ('listas_precios', 'compras'), ('listas_precios_items', 'compras'),
  ('ordenes_compra', 'compras'), ('ordenes_compra_items', 'compras'),
  ('contratos', 'compras'), ('contratos_adicionales', 'compras'), ('certificados_avance', 'compras'),
  ('documentos_proveedor', 'proveedores'), ('ordenes_pago', 'pagos'), ('ordenes_pago_documentos', 'pagos'),
  ('pagos_proveedor', 'pagos'), ('retenciones', 'pagos'),
  ('presupuesto_partidas', 'obra'), ('cronograma_tareas', 'obra'),
  ('almacenes', 'stock'), ('stock_movimientos', 'stock'),
  ('tareas', 'tareas'), ('eventos', 'tareas'),
  ('unidades', 'comercial'), ('prospectos', 'comercial'),
  ('ventas', 'clientes'), ('cuotas_cliente', 'clientes'), ('facturas_cliente', 'clientes'),
  ('cobranzas', 'clientes'), ('envios_cliente', 'clientes'),
  ('movimientos_inversor', 'inversores'),
  ('cuentas_tesoreria', 'tesoreria'), ('movimientos_tesoreria', 'tesoreria'), ('cheques', 'tesoreria'),
  ('asientos', 'contabilidad'), ('asiento_lineas', 'contabilidad'),
  ('cashflow_proyectado', 'cashflow'), ('aprobacion_reglas', 'aprobaciones'), ('aprobaciones', 'aprobaciones'),
  ('operaciones_inmobiliarias', 'inmobiliaria'), ('liquidaciones', 'inmobiliaria'),
  ('bienes_uso', 'bienes_uso'), ('dashboards', 'dashboard')
) as x(t, m);

-- Perfiles: cada uno ve el suyo; administradores y gestores de usuarios ven y editan todos.
alter table perfiles enable row level security;
drop policy if exists ver on perfiles;
drop policy if exists editar on perfiles;
create policy ver on perfiles for select to authenticated using (id = auth.uid() or public.tiene_permiso('usuarios', 'ver'));
create policy editar on perfiles for update to authenticated using (public.tiene_permiso('usuarios', 'editar'));

-- ───────────────────────── Datos iniciales ─────────────────────────
insert into roles (nombre, descripcion, permisos) values
 ('Analista', 'Cashflow, tabla presupuestal y tableros',
  '{"dashboard":{"ver":true},"cashflow":{"ver":true,"crear":true,"editar":true},"obra":{"ver":true},"proyectos":{"ver":true}}'),
 ('Contabilidad', 'Asientos, cierres y reportes contables',
  '{"contabilidad":{"ver":true,"crear":true,"editar":true,"eliminar":true},"proyectos":{"ver":true},"proveedores":{"ver":true},"clientes":{"ver":true},"tesoreria":{"ver":true}}'),
 ('Dirección de obra', 'Pedidos, certificados de avance y cronograma',
  '{"compras":{"ver":true,"crear":true,"editar":true},"obra":{"ver":true,"crear":true,"editar":true},"stock":{"ver":true,"crear":true},"tareas":{"ver":true,"crear":true,"editar":true},"proyectos":{"ver":true}}'),
 ('Gestión de cobranzas', 'Cuotas, cobranzas, facturas y recordatorios a clientes',
  '{"clientes":{"ver":true,"crear":true,"editar":true},"comercial":{"ver":true},"proyectos":{"ver":true}}'),
 ('Gestión de compras', 'Pedidos, órdenes de compra, contratos y listas de precios',
  '{"compras":{"ver":true,"crear":true,"editar":true,"eliminar":true},"proveedores":{"ver":true,"crear":true,"editar":true},"proyectos":{"ver":true}}'),
 ('Gestión de pagos', 'Facturas de proveedores, órdenes de pago y pagos',
  '{"proveedores":{"ver":true,"crear":true,"editar":true},"pagos":{"ver":true,"crear":true,"editar":true},"tesoreria":{"ver":true},"proyectos":{"ver":true}}'),
 ('Gestión de ventas', 'Unidades, prospectos, ventas y cuentas corrientes de clientes',
  '{"comercial":{"ver":true,"crear":true,"editar":true},"clientes":{"ver":true,"crear":true,"editar":true},"proyectos":{"ver":true}}'),
 ('Tesorería', 'Cajas, bancos, cheques, saldos y cashflow',
  '{"tesoreria":{"ver":true,"crear":true,"editar":true,"eliminar":true},"pagos":{"ver":true,"crear":true},"clientes":{"ver":true},"cashflow":{"ver":true},"proyectos":{"ver":true}}')
on conflict (nombre) do nothing;

insert into cuentas_contables (codigo, nombre, tipo, imputable) values
 ('1', 'Activo', 'activo', false),
 ('1.1.01', 'Caja', 'activo', true),
 ('1.1.02', 'Bancos', 'activo', true),
 ('1.1.03', 'Valores a depositar', 'activo', true),
 ('1.2.01', 'Deudores por ventas', 'activo', true),
 ('1.3.01', 'Obras en curso', 'activo', true),
 ('1.4.01', 'Bienes de uso', 'activo', true),
 ('2', 'Pasivo', 'pasivo', false),
 ('2.1.01', 'Proveedores', 'pasivo', true),
 ('2.1.02', 'Anticipos de clientes', 'pasivo', true),
 ('2.1.03', 'Retenciones a depositar', 'pasivo', true),
 ('2.2.01', 'Aportes de inversores a devolver', 'pasivo', true),
 ('3', 'Patrimonio neto', 'patrimonio', false),
 ('3.1.01', 'Capital', 'patrimonio', true),
 ('3.2.01', 'Resultados acumulados', 'patrimonio', true),
 ('4', 'Ingresos', 'ingreso', false),
 ('4.1.01', 'Ventas de unidades', 'ingreso', true),
 ('4.1.02', 'Alquileres', 'ingreso', true),
 ('4.1.03', 'Comisiones inmobiliarias', 'ingreso', true),
 ('5', 'Egresos', 'egreso', false),
 ('5.1.01', 'Costo de construcción', 'egreso', true),
 ('5.2.01', 'Gastos administrativos', 'egreso', true),
 ('5.2.02', 'Gastos comerciales', 'egreso', true),
 ('5.3.01', 'Gastos financieros', 'egreso', true)
on conflict (codigo) do nothing;

insert into rubros (codigo, nombre, tipo) select * from (values
 ('01', 'Terreno', 'egreso'), ('02', 'Proyecto y dirección', 'egreso'), ('03', 'Trámites y derechos', 'egreso'),
 ('04', 'Movimiento de suelos', 'egreso'), ('05', 'Estructura', 'egreso'), ('06', 'Mampostería', 'egreso'),
 ('07', 'Instalación sanitaria', 'egreso'), ('08', 'Instalación eléctrica', 'egreso'), ('09', 'Instalación de gas', 'egreso'),
 ('10', 'Revoques y yesería', 'egreso'), ('11', 'Pisos y revestimientos', 'egreso'), ('12', 'Carpinterías', 'egreso'),
 ('13', 'Ascensores', 'egreso'), ('14', 'Pintura', 'egreso'), ('15', 'Gastos generales de obra', 'egreso'),
 ('16', 'Comercialización', 'egreso'), ('17', 'Impuestos', 'egreso'),
 ('90', 'Ventas de unidades', 'ingreso'), ('91', 'Aportes de inversores', 'ingreso')
) v(c, n, t) where not exists (select 1 from rubros where proyecto_id is null);

-- Accesos explícitos para la API: solo usuarios autenticados (RLS decide qué ve cada uno).
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on all tables in schema public from anon;
-- REIMS Desarrollos · Automatismos: pagos, cobranzas y movimientos de inversores impactan en tesorería.

create or replace function public.sincronizar_tesoreria() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_tipo text;
  v_concepto text;
  v_cuenta uuid;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    delete from movimientos_tesoreria where origen = tg_argv[0] and origen_id = old.id;
  end if;
  if tg_op = 'DELETE' then return old; end if;

  if tg_argv[0] = 'pago' then
    v_tipo := 'egreso';
    v_cuenta := new.cuenta_tesoreria_id;
    select 'Pago a ' || razon_social into v_concepto from proveedores where id = new.proveedor_id;
  elsif tg_argv[0] = 'cobranza' then
    v_tipo := 'ingreso';
    v_cuenta := new.cuenta_tesoreria_id;
    select 'Cobranza de ' || nombre into v_concepto from clientes where id = new.cliente_id;
  else
    v_tipo := case when new.tipo = 'retiro' then 'egreso' else 'ingreso' end;
    v_cuenta := new.cuenta_tesoreria_id;
    select initcap(new.tipo) || ' de ' || nombre into v_concepto from inversores where id = new.inversor_id;
  end if;

  if v_cuenta is not null then
    insert into movimientos_tesoreria (proyecto_id, cuenta_id, fecha, tipo, concepto, moneda, monto, origen, origen_id)
    values (new.proyecto_id, v_cuenta, new.fecha, v_tipo, coalesce(v_concepto, tg_argv[0]), new.moneda, new.monto, tg_argv[0], new.id);
  end if;
  return new;
end $$;

drop trigger if exists tesoreria_pago on pagos_proveedor;
create trigger tesoreria_pago after insert or update or delete on pagos_proveedor
  for each row execute function public.sincronizar_tesoreria('pago');

drop trigger if exists tesoreria_cobranza on cobranzas;
create trigger tesoreria_cobranza after insert or update or delete on cobranzas
  for each row execute function public.sincronizar_tesoreria('cobranza');

drop trigger if exists tesoreria_inversor on movimientos_inversor;
create trigger tesoreria_inversor after insert or update or delete on movimientos_inversor
  for each row execute function public.sincronizar_tesoreria('inversor');

-- Al pagar una cuota completa, se marca como pagada.
create or replace function public.actualizar_cuota() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_id uuid := coalesce(new.cuota_id, old.cuota_id);
begin
  if v_id is not null then
    update cuotas_cliente c set estado = case
      when (select coalesce(sum(monto), 0) from cobranzas where cuota_id = v_id) >= c.monto + c.ajuste - c.bonificacion then 'pagada'
      when c.vencimiento < current_date then 'vencida' else 'pendiente' end
    where c.id = v_id;
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists cuota_estado on cobranzas;
create trigger cuota_estado after insert or update or delete on cobranzas
  for each row execute function public.actualizar_cuota();

-- Saldo pendiente de cada documento de proveedor según las órdenes de pago pagadas
create or replace view documentos_saldo with (security_invoker = true) as
select d.id, d.proyecto_id, d.proveedor_id, d.total,
       coalesce(sum(opd.monto) filter (where op.estado = 'pagada'), 0) as pagado,
       d.total - coalesce(sum(opd.monto) filter (where op.estado = 'pagada'), 0) as saldo
from documentos_proveedor d
left join ordenes_pago_documentos opd on opd.documento_id = d.id
left join ordenes_pago op on op.id = opd.orden_pago_id
group by d.id;

grant select on documentos_saldo to authenticated;
revoke all on documentos_saldo from anon;
