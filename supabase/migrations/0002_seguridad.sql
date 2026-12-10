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
