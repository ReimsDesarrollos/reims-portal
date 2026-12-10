-- REIMS Desarrollos · Proyecto de PRUEBA con datos inventados.
-- Todo lo que crea este script lleva "PRUEBA" en el nombre para poder borrarlo después
-- con supabase/demo/borrar_prueba.sql. Ejecutar una sola vez en el SQL Editor.

do $$
declare
  hoy date := current_date;
  ini date := date_trunc('month', current_date)::date - interval '8 months';
  adm uuid;
  rs uuid; pid uuid;
  cc_obra uuid; cc_adm uuid;
  r_terreno uuid; r_proy uuid; r_suelos uuid; r_estr uuid; r_mamp uuid; r_sani uuid; r_elec uuid;
  r_gg uuid; r_com uuid; r_ventas uuid; r_aportes uuid;
  i_horm uuid; i_hierro uuid; i_ladr uuid; i_cem uuid; i_cano uuid; i_cable uuid;
  pv_horm uuid; pv_hierro uuid; pv_corr uuid; pv_elec uuid; pv_estudio uuid; pv_suelos uuid;
  cl1 uuid; cl2 uuid; cl3 uuid; cl4 uuid;
  inv1 uuid; inv2 uuid; inv3 uuid;
  banco_ars uuid; banco_usd uuid; caja uuid;
  op1 uuid; oc1 uuid; oc2 uuid; oc3 uuid; oc4 uuid;
  d1 uuid; d2 uuid; d3 uuid; d4 uuid; d5 uuid;
  opg1 uuid; opg2 uuid; opg3 uuid;
  pg1 uuid;
  ctr1 uuid; ctr2 uuid;
  alm uuid;
  u uuid; v1 uuid; v2 uuid; v3 uuid;
  t1 uuid; t2 uuid; t3 uuid; t4 uuid; t5 uuid; t6 uuid;
  q uuid; k int;
  a1 uuid;
  oi uuid;
begin
  if exists (select 1 from proyectos where nombre like '%PRUEBA%') then
    raise exception 'El proyecto de PRUEBA ya existe. Borralo primero con borrar_prueba.sql.';
  end if;
  select id into adm from perfiles where es_admin order by created_at limit 1;

  -- ───────── Empresa y proyecto ─────────
  insert into razones_sociales (nombre, cuit, condicion_iva, domicilio, punto_venta)
  values ('Fideicomiso Torre Parque (PRUEBA)', '30-71999999-1', 'Responsable inscripto', 'Bv. Oroño 1500, Rosario', 3)
  returning id into rs;

  insert into proyectos (nombre, tipo, razon_social_id, moneda, tipo_cambio, provincia, ciudad, direccion,
                         fecha_inicio, fecha_fin, tipo_construccion, modalidad_ajuste, superficie_m2, estado)
  values ('Torre Parque (PRUEBA)', 'desarrollo', rs, 'ARS', 1450, 'Santa Fe', 'Rosario', 'Bv. Oroño 1500',
          ini, ini + interval '26 months', 'edificio en altura', 'CAC', 4200, 'activo')
  returning id into pid;

  if adm is not null then
    insert into proyecto_miembros values (pid, adm) on conflict do nothing;
  end if;

  insert into centros_costo (proyecto_id, codigo, nombre) values (pid, 'OBRA', 'Obra') returning id into cc_obra;
  insert into centros_costo (proyecto_id, codigo, nombre) values (pid, 'ADM', 'Administración') returning id into cc_adm;

  insert into rubros (proyecto_id, codigo, nombre, tipo)
  select pid, codigo, nombre, tipo from rubros where proyecto_id is null;
  select id into r_terreno from rubros where proyecto_id = pid and codigo = '01';
  select id into r_proy    from rubros where proyecto_id = pid and codigo = '02';
  select id into r_suelos  from rubros where proyecto_id = pid and codigo = '04';
  select id into r_estr    from rubros where proyecto_id = pid and codigo = '05';
  select id into r_mamp    from rubros where proyecto_id = pid and codigo = '06';
  select id into r_sani    from rubros where proyecto_id = pid and codigo = '07';
  select id into r_elec    from rubros where proyecto_id = pid and codigo = '08';
  select id into r_gg      from rubros where proyecto_id = pid and codigo = '15';
  select id into r_com     from rubros where proyecto_id = pid and codigo = '16';
  select id into r_ventas  from rubros where proyecto_id = pid and codigo = '90';
  select id into r_aportes from rubros where proyecto_id = pid and codigo = '91';

  insert into items (proyecto_id, rubro_id, codigo, nombre, unidad) values (pid, r_estr, 'H30', 'Hormigón H-30', 'm3') returning id into i_horm;
  insert into items (proyecto_id, rubro_id, codigo, nombre, unidad) values (pid, r_estr, 'ADN12', 'Hierro ADN 420 Ø12', 'tn') returning id into i_hierro;
  insert into items (proyecto_id, rubro_id, codigo, nombre, unidad) values (pid, r_mamp, 'LH18', 'Ladrillo hueco 18x18x33', 'u') returning id into i_ladr;
  insert into items (proyecto_id, rubro_id, codigo, nombre, unidad) values (pid, r_mamp, 'CEM50', 'Cemento portland x 50 kg', 'bolsa') returning id into i_cem;
  insert into items (proyecto_id, rubro_id, codigo, nombre, unidad) values (pid, r_sani, 'PP110', 'Caño PP 110 mm', 'm') returning id into i_cano;
  insert into items (proyecto_id, rubro_id, codigo, nombre, unidad) values (pid, r_elec, 'CAB25', 'Cable unipolar 2,5 mm', 'rollo') returning id into i_cable;

  -- ───────── Maestros ─────────
  insert into proveedores (razon_social, cuit, condicion_iva, rubro, email, telefono, contacto)
  values ('Hormigonera del Litoral SA (PRUEBA)', '30-70000001-5', 'Responsable inscripto', 'Hormigón', 'ventas@ejemplo.com', '341 400-0001', 'Marcos Ríos') returning id into pv_horm;
  insert into proveedores (razon_social, cuit, condicion_iva, rubro, email, telefono, contacto)
  values ('Aceros Rosario SRL (PRUEBA)', '30-70000002-3', 'Responsable inscripto', 'Hierro', 'pedidos@ejemplo.com', '341 400-0002', 'Laura Gómez') returning id into pv_hierro;
  insert into proveedores (razon_social, cuit, condicion_iva, rubro, email, telefono, contacto)
  values ('Corralón San Martín (PRUEBA)', '20-30000003-7', 'Responsable inscripto', 'Materiales', 'corralon@ejemplo.com', '341 400-0003', 'Jorge Paz') returning id into pv_corr;
  insert into proveedores (razon_social, cuit, condicion_iva, rubro, email, telefono, contacto)
  values ('Instalaciones Eléctricas Sur (PRUEBA)', '30-70000004-1', 'Responsable inscripto', 'Electricidad', 'obras@ejemplo.com', '341 400-0004', 'Ana Ferreyra') returning id into pv_elec;
  insert into proveedores (razon_social, cuit, condicion_iva, rubro, email, telefono, contacto)
  values ('Estudio Arq. Bianchi (PRUEBA)', '20-25000005-9', 'Monotributo', 'Proyecto y dirección', 'estudio@ejemplo.com', '341 400-0005', 'Paula Bianchi') returning id into pv_estudio;
  insert into proveedores (razon_social, cuit, condicion_iva, rubro, email, telefono, contacto)
  values ('Movimientos de Suelo Funes (PRUEBA)', '30-70000006-8', 'Responsable inscripto', 'Excavaciones', 'funes@ejemplo.com', '341 400-0006', 'Diego Sosa') returning id into pv_suelos;

  insert into clientes (nombre, documento, condicion_iva, email, telefono) values ('Martina López (PRUEBA)', '30111222', 'Consumidor final', 'martina@ejemplo.com', '341 500-0001') returning id into cl1;
  insert into clientes (nombre, documento, condicion_iva, email, telefono) values ('Federico Álvarez (PRUEBA)', '28333444', 'Consumidor final', 'fede@ejemplo.com', '341 500-0002') returning id into cl2;
  insert into clientes (nombre, documento, condicion_iva, email, telefono) values ('Inversiones Norte SA (PRUEBA)', '30-71555666-2', 'Responsable inscripto', 'admin@ejemplo.com', '341 500-0003') returning id into cl3;
  insert into clientes (nombre, documento, condicion_iva, email, telefono) values ('Sofía Benítez (PRUEBA)', '35777888', 'Consumidor final', 'sofia@ejemplo.com', '341 500-0004') returning id into cl4;

  insert into inversores (nombre, documento, email) values ('Grupo Inversor Paraná (PRUEBA)', '30-71222333-4', 'grupo@ejemplo.com') returning id into inv1;
  insert into inversores (nombre, documento, email) values ('Carlos Méndez (PRUEBA)', '22111000', 'carlos@ejemplo.com') returning id into inv2;
  insert into inversores (nombre, documento, email) values ('Lucía Romero (PRUEBA)', '27999000', 'lucia@ejemplo.com') returning id into inv3;

  -- ───────── Tesorería ─────────
  insert into cuentas_tesoreria (nombre, tipo, razon_social_id, banco, numero, moneda, saldo_inicial)
  values ('Banco Santa Fe ARS (PRUEBA)', 'banco', rs, 'Banco de Santa Fe', '123-456789/0', 'ARS', 25000000) returning id into banco_ars;
  insert into cuentas_tesoreria (nombre, tipo, razon_social_id, banco, numero, moneda, saldo_inicial)
  values ('Banco Galicia USD (PRUEBA)', 'banco', rs, 'Banco Galicia', '987-654321/0', 'USD', 0) returning id into banco_usd;
  insert into cuentas_tesoreria (nombre, tipo, razon_social_id, moneda, saldo_inicial)
  values ('Caja obra (PRUEBA)', 'caja', rs, 'ARS', 500000) returning id into caja;

  -- Aportes de inversores (generan ingresos en tesorería automáticamente)
  insert into movimientos_inversor (proyecto_id, inversor_id, tipo, fecha, moneda, monto, cuenta_tesoreria_id, participacion_pct, referencia) values
    (pid, inv1, 'aporte', ini + 5,  'USD', 300000, banco_usd, 50, 'Aporte inicial'),
    (pid, inv2, 'aporte', ini + 10, 'USD', 180000, banco_usd, 30, 'Aporte inicial'),
    (pid, inv3, 'aporte', ini + 12, 'USD', 120000, banco_usd, 20, 'Aporte inicial'),
    (pid, inv1, 'aporte', ini + 120,'USD', 100000, banco_usd, 50, 'Segundo llamado de capital');

  -- Movimientos manuales y un cambio de moneda
  q := gen_random_uuid();
  insert into movimientos_tesoreria (proyecto_id, cuenta_id, fecha, tipo, concepto, rubro_id, moneda, monto, tipo_cambio, transferencia_id, origen) values
    (pid, banco_usd, ini + 30, 'egreso',  'Venta de USD para obra', null, 'USD', 100000, 1400, q, 'manual'),
    (pid, banco_ars, ini + 30, 'ingreso', 'Venta de USD para obra', null, 'ARS', 140000000, 1400, q, 'manual'),
    (pid, banco_usd, ini + 3,  'egreso',  'Pago saldo terreno', r_terreno, 'USD', 350000, null, null, 'manual'),
    (pid, caja,      hoy - 20, 'egreso',  'Viáticos y gastos menores de obra', r_gg, 'ARS', 180000, null, null, 'manual'),
    (pid, banco_ars, hoy - 15, 'egreso',  'Comisión bancaria', r_gg, 'ARS', 45000, null, null, 'manual');

  -- Cheques
  insert into cheques (proyecto_id, tipo, es_echeq, banco, numero, librador, fecha_emision, fecha_pago, monto, estado, cuenta_id) values
    (pid, 'recibido', true,  'Banco Nación', '00045871', 'Inversiones Norte SA (PRUEBA)', hoy - 10, hoy + 20, 3500000, 'en_cartera', null),
    (pid, 'emitido',  false, 'Banco de Santa Fe', '00012003', 'Fideicomiso Torre Parque (PRUEBA)', hoy - 5, hoy + 25, 2200000, 'entregado', banco_ars);

  -- ───────── Presupuesto (base 0) ─────────
  insert into presupuesto_partidas (proyecto_id, rubro_id, descripcion, unidad, cantidad, precio_unitario) values
    (pid, r_terreno, 'Compra de terreno', 'gl', 1, 507500000),
    (pid, r_proy,    'Proyecto, dirección y honorarios', 'gl', 1, 95000000),
    (pid, r_suelos,  'Excavación y submuración', 'm3', 2800, 28000),
    (pid, r_estr,    'Hormigón H-30', 'm3', 1900, 185000),
    (pid, r_estr,    'Hierro ADN 420', 'tn', 210, 1650000),
    (pid, r_mamp,    'Mampostería de ladrillo hueco', 'm2', 6500, 32000),
    (pid, r_sani,    'Instalación sanitaria completa', 'gl', 1, 160000000),
    (pid, r_elec,    'Instalación eléctrica completa', 'gl', 1, 175000000),
    (pid, r_gg,      'Gastos generales de obra', 'mes', 26, 6500000),
    (pid, r_com,     'Comercialización y publicidad', 'gl', 1, 60000000);

  -- ───────── Cronograma (Gantt) ─────────
  insert into cronograma_tareas (proyecto_id, rubro_id, nombre, inicio, fin, avance_pct, responsable, orden)
  values (pid, r_proy, 'Proyecto y permisos', ini, ini + 60, 100, 'Estudio Bianchi', 1) returning id into t1;
  insert into cronograma_tareas (proyecto_id, rubro_id, nombre, inicio, fin, avance_pct, depende_de, responsable, orden)
  values (pid, r_suelos, 'Excavación y submuración', ini + 61, ini + 120, 100, t1, 'Mov. Suelo Funes', 2) returning id into t2;
  insert into cronograma_tareas (proyecto_id, rubro_id, nombre, inicio, fin, avance_pct, depende_de, responsable, orden)
  values (pid, r_estr, 'Estructura de hormigón', ini + 121, ini + 400, 35, t2, 'Jefe de obra', 3) returning id into t3;
  insert into cronograma_tareas (proyecto_id, rubro_id, nombre, inicio, fin, avance_pct, depende_de, responsable, orden)
  values (pid, r_mamp, 'Mampostería', ini + 220, ini + 520, 5, t3, 'Jefe de obra', 4) returning id into t4;
  insert into cronograma_tareas (proyecto_id, rubro_id, nombre, inicio, fin, avance_pct, depende_de, responsable, orden)
  values (pid, r_sani, 'Instalación sanitaria', ini + 300, ini + 620, 0, t4, 'Subcontrato', 5) returning id into t5;
  insert into cronograma_tareas (proyecto_id, rubro_id, nombre, inicio, fin, avance_pct, depende_de, responsable, orden)
  values (pid, r_elec, 'Instalación eléctrica', ini + 300, ini + 650, 0, t4, 'Instalaciones Eléctricas Sur', 6) returning id into t6;
  insert into cronograma_tareas (proyecto_id, nombre, inicio, fin, avance_pct, depende_de, responsable, orden)
  values (pid, 'Terminaciones y entrega', ini + 620, ini + 780, 0, t6, 'Jefe de obra', 7);

  -- ───────── Compras ─────────
  insert into ordenes_pedido (proyecto_id, fecha, solicitante, descripcion, estado)
  values (pid, hoy - 40, 'Jefe de obra', 'Materiales para losa piso 3', 'comprada') returning id into op1;
  insert into ordenes_pedido_items (orden_pedido_id, item_id, descripcion, cantidad, unidad) values
    (op1, i_horm, 'Hormigón H-30', 120, 'm3'), (op1, i_hierro, 'Hierro ADN 420 Ø12', 14, 'tn');
  insert into ordenes_pedido (proyecto_id, fecha, solicitante, descripcion, estado)
  values (pid, hoy - 3, 'Capataz', 'Ladrillos y cemento para mampostería PB', 'pendiente') returning id into q;
  insert into ordenes_pedido_items (orden_pedido_id, item_id, descripcion, cantidad, unidad) values
    (q, i_ladr, 'Ladrillo hueco 18x18x33', 12000, 'u'), (q, i_cem, 'Cemento portland x 50 kg', 300, 'bolsa');

  insert into listas_precios (proyecto_id, proveedor_id, nombre, vigencia_desde, vigencia_hasta, moneda)
  values (pid, pv_corr, 'Lista Corralón San Martín (PRUEBA)', hoy - 30, hoy + 30, 'ARS') returning id into q;
  insert into listas_precios_items (lista_precios_id, item_id, descripcion, unidad, precio) values
    (q, i_ladr, 'Ladrillo hueco 18x18x33', 'u', 980), (q, i_cem, 'Cemento portland x 50 kg', 'bolsa', 11500);

  insert into ordenes_compra (proyecto_id, proveedor_id, orden_pedido_id, fecha, condicion_pago, rubro_id, centro_costo_id, total, estado, observaciones)
  values (pid, pv_horm, op1, hoy - 38, '30 días', r_estr, cc_obra, 22200000, 'aprobada', 'Entrega en 3 tandas') returning id into oc1;
  insert into ordenes_compra_items (orden_compra_id, item_id, descripcion, cantidad, unidad, precio_unitario) values (oc1, i_horm, 'Hormigón H-30', 120, 'm3', 185000);
  insert into ordenes_compra (proyecto_id, proveedor_id, orden_pedido_id, fecha, condicion_pago, rubro_id, centro_costo_id, total, estado)
  values (pid, pv_hierro, op1, hoy - 37, 'Contado', r_estr, cc_obra, 23100000, 'aprobada') returning id into oc2;
  insert into ordenes_compra_items (orden_compra_id, item_id, descripcion, cantidad, unidad, precio_unitario) values (oc2, i_hierro, 'Hierro ADN 420 Ø12', 14, 'tn', 1650000);
  insert into ordenes_compra (proyecto_id, proveedor_id, fecha, condicion_pago, rubro_id, centro_costo_id, total, estado)
  values (pid, pv_corr, hoy - 2, '15 días', r_mamp, cc_obra, 15210000, 'pendiente_aprobacion') returning id into oc3;
  insert into ordenes_compra_items (orden_compra_id, item_id, descripcion, cantidad, unidad, precio_unitario) values
    (oc3, i_ladr, 'Ladrillo hueco 18x18x33', 12000, 'u', 980), (oc3, i_cem, 'Cemento portland x 50 kg', 300, 'bolsa', 11500);
  insert into ordenes_compra (proyecto_id, proveedor_id, fecha, condicion_pago, rubro_id, centro_costo_id, total, estado)
  values (pid, pv_elec, hoy - 1, '30 días', r_elec, cc_obra, 3600000, 'borrador') returning id into oc4;
  insert into ordenes_compra_items (orden_compra_id, item_id, descripcion, cantidad, unidad, precio_unitario) values (oc4, i_cable, 'Cable unipolar 2,5 mm', 80, 'rollo', 45000);

  -- Contratos y certificados de avance
  insert into contratos (proyecto_id, tipo, proveedor_id, numero, objeto, fecha, monto, indice_ajuste, anticipo_pct, fondo_reparo_pct, estado)
  values (pid, 'proveedor', pv_suelos, 'C-001', 'Excavación y submuración de subsuelo', ini + 55, 78400000, 'CAC', 20, 5, 'finalizado') returning id into ctr1;
  insert into contratos (proyecto_id, tipo, proveedor_id, numero, objeto, fecha, monto, indice_ajuste, anticipo_pct, fondo_reparo_pct, estado)
  values (pid, 'proveedor', pv_estudio, 'C-002', 'Proyecto ejecutivo y dirección de obra', ini, 95000000, 'CAC', 10, 0, 'vigente') returning id into ctr2;
  insert into contratos_adicionales (contrato_id, tipo, descripcion, monto, fecha) values
    (ctr1, 'adicional', 'Retiro de tosca adicional', 4200000, ini + 100);
  insert into certificados_avance (proyecto_id, contrato_id, numero, periodo, avance_pct, monto, estado) values
    (pid, ctr1, 1, (ini + 70)::date, 50, 39200000, 'aprobado'),
    (pid, ctr1, 2, (ini + 110)::date, 100, 39200000, 'aprobado'),
    (pid, ctr2, 1, (hoy - 30)::date, 60, 57000000, 'pendiente_aprobacion');

  -- Facturas de proveedores
  insert into documentos_proveedor (proyecto_id, proveedor_id, tipo, letra, numero, fecha, vencimiento, orden_compra_id, rubro_id, centro_costo_id, neto, iva, total, estado)
  values (pid, pv_horm, 'factura', 'A', '0004-00012345', hoy - 30, hoy, oc1, r_estr, cc_obra, 18347107.44, 3852892.56, 22200000, 'pagado') returning id into d1;
  insert into documentos_proveedor (proyecto_id, proveedor_id, tipo, letra, numero, fecha, vencimiento, orden_compra_id, rubro_id, centro_costo_id, neto, iva, total, estado)
  values (pid, pv_hierro, 'factura', 'A', '0002-00004567', hoy - 33, hoy - 33, oc2, r_estr, cc_obra, 19090909.09, 4009090.91, 23100000, 'pagado') returning id into d2;
  insert into documentos_proveedor (proyecto_id, proveedor_id, tipo, letra, numero, fecha, vencimiento, rubro_id, centro_costo_id, neto, iva, total, estado)
  values (pid, pv_estudio, 'factura', 'C', '0001-00000321', hoy - 25, hoy + 5, r_proy, cc_adm, 57000000, 0, 57000000, 'pendiente') returning id into d3;
  insert into documentos_proveedor (proyecto_id, proveedor_id, tipo, letra, numero, fecha, vencimiento, rubro_id, centro_costo_id, neto, iva, total, estado)
  values (pid, pv_suelos, 'factura', 'A', '0003-00000888', ini + 112, ini + 140, r_suelos, cc_obra, 68264462.81, 14335537.19, 82600000, 'pagado') returning id into d4;
  insert into documentos_proveedor (proyecto_id, proveedor_id, tipo, letra, numero, fecha, vencimiento, rubro_id, centro_costo_id, neto, iva, total, estado)
  values (pid, pv_corr, 'factura', 'A', '0007-00002211', hoy - 8, hoy + 7, r_mamp, cc_obra, 2479338.84, 520661.16, 3000000, 'pendiente') returning id into d5;

  -- Órdenes de pago y pagos (los pagos descuentan del banco automáticamente)
  insert into ordenes_pago (proyecto_id, proveedor_id, fecha, total, estado) values (pid, pv_hierro, hoy - 32, 23100000, 'pagada') returning id into opg1;
  insert into ordenes_pago_documentos (orden_pago_id, documento_id, monto) values (opg1, d2, 23100000);
  insert into pagos_proveedor (proyecto_id, proveedor_id, orden_pago_id, fecha, medio, cuenta_tesoreria_id, monto, retenciones, referencia)
  values (pid, pv_hierro, opg1, hoy - 32, 'transferencia', banco_ars, 22560000, 540000, 'Transf. 88123') returning id into pg1;
  insert into retenciones (proyecto_id, sujeto, proveedor_id, pago_id, impuesto, numero_certificado, fecha, base_imponible, monto)
  values (pid, 'proveedor', pv_hierro, pg1, 'Ganancias', 'RG-000101', hoy - 32, 19090909.09, 540000);

  insert into ordenes_pago (proyecto_id, proveedor_id, fecha, total, estado) values (pid, pv_horm, hoy - 1, 22200000, 'pagada') returning id into opg2;
  insert into ordenes_pago_documentos (orden_pago_id, documento_id, monto) values (opg2, d1, 22200000);
  insert into pagos_proveedor (proyecto_id, proveedor_id, orden_pago_id, fecha, medio, cuenta_tesoreria_id, monto, referencia)
  values (pid, pv_horm, opg2, hoy - 1, 'echeq', banco_ars, 22200000, 'eCheq 5521');

  insert into ordenes_pago (proyecto_id, proveedor_id, fecha, total, estado) values (pid, pv_suelos, ini + 141, 82600000, 'pagada') returning id into q;
  insert into ordenes_pago_documentos (orden_pago_id, documento_id, monto) values (q, d4, 82600000);
  insert into pagos_proveedor (proyecto_id, proveedor_id, orden_pago_id, fecha, medio, cuenta_tesoreria_id, monto, referencia)
  values (pid, pv_suelos, q, ini + 141, 'transferencia', banco_ars, 82600000, 'Transf. 70011');

  insert into ordenes_pago (proyecto_id, proveedor_id, fecha, total, estado, observaciones)
  values (pid, pv_estudio, hoy, 57000000, 'pendiente_aprobacion', 'Certificado 1 de dirección de obra') returning id into opg3;
  insert into ordenes_pago_documentos (orden_pago_id, documento_id, monto) values (opg3, d3, 57000000);

  -- Pago a cuenta
  insert into pagos_proveedor (proyecto_id, proveedor_id, fecha, medio, cuenta_tesoreria_id, monto, es_a_cuenta, referencia)
  values (pid, pv_elec, hoy - 6, 'transferencia', banco_ars, 1500000, true, 'Anticipo materiales');

  -- ───────── Stock ─────────
  insert into almacenes (proyecto_id, nombre, ubicacion) values (pid, 'Depósito obra (PRUEBA)', 'Subsuelo') returning id into alm;
  insert into stock_movimientos (proyecto_id, almacen_id, item_id, tipo, cantidad, fecha, referencia) values
    (pid, alm, i_cem, 'ingreso', 400, hoy - 35, 'Remito 1201'),
    (pid, alm, i_cem, 'egreso', 260, hoy - 12, 'Consumo losa'),
    (pid, alm, i_ladr, 'ingreso', 5000, hoy - 20, 'Remito 1250'),
    (pid, alm, i_ladr, 'egreso', 1800, hoy - 4, 'Consumo PB'),
    (pid, alm, i_cable, 'ingreso', 20, hoy - 6, 'Remito 3301');

  -- ───────── Tareas y calendario ─────────
  insert into tareas (proyecto_id, titulo, descripcion, responsable, prioridad, estado, vencimiento) values
    (pid, 'Aprobar OC de ladrillos', 'Revisar precios contra la lista vigente', 'Dan', 'alta', 'pendiente', hoy + 2),
    (pid, 'Renovar seguro de obra', null, 'Administración', 'media', 'en_curso', hoy + 10),
    (pid, 'Enviar estado de cuenta a inversores', null, 'Administración', 'media', 'pendiente', hoy + 5),
    (pid, 'Conformar certificado 1 del estudio', null, 'Dirección de obra', 'alta', 'hecha', hoy - 2);
  insert into eventos (proyecto_id, titulo, fecha, hora, descripcion) values
    (pid, 'Hormigonado losa piso 4', hoy + 3, '07:00', 'Confirmar bombas con la hormigonera'),
    (pid, 'Reunión de inversores', hoy + 8, '18:30', 'Presentación de avance'),
    (pid, 'Visita de obra con clientes', hoy + 12, '10:00', null);

  -- ───────── Unidades y ventas ─────────
  for k in 1..10 loop
    insert into unidades (proyecto_id, codigo, tipo, piso, ambientes, m2_cubiertos, m2_totales, moneda, precio_lista, estado)
    values (pid, k || 'A', 'departamento', k::text, 3, 78, 86, 'USD', 145000 + k * 2500, 'disponible');
    insert into unidades (proyecto_id, codigo, tipo, piso, ambientes, m2_cubiertos, m2_totales, moneda, precio_lista, estado)
    values (pid, k || 'B', 'departamento', k::text, 2, 52, 58, 'USD', 98000 + k * 1800, 'disponible');
  end loop;
  for k in 1..6 loop
    insert into unidades (proyecto_id, codigo, tipo, piso, m2_totales, moneda, precio_lista, estado)
    values (pid, 'CO' || k, 'cochera', 'SS', 13, 'USD', 22000, 'disponible');
  end loop;
  insert into unidades (proyecto_id, codigo, tipo, piso, m2_cubiertos, m2_totales, moneda, precio_lista, estado)
  values (pid, 'L1', 'local', 'PB', 95, 95, 'USD', 210000, 'disponible');

  -- Venta 1: 2A con anticipo y 12 cuotas
  update unidades set estado = 'vendida', cliente_id = cl1 where proyecto_id = pid and codigo = '2A' returning id into u;
  insert into ventas (proyecto_id, cliente_id, unidad_id, fecha, moneda, precio_total, anticipo, cuotas, indice_ajuste, condiciones)
  values (pid, cl1, u, ini + 40, 'USD', 150000, 60000, 12, 'CAC', 'Anticipo 40% y 12 cuotas mensuales ajustables por CAC') returning id into v1;
  for k in 1..12 loop
    insert into cuotas_cliente (proyecto_id, venta_id, numero, vencimiento, moneda, monto)
    values (pid, v1, k, (ini + 40 + (k * interval '1 month'))::date, 'USD', 7500);
  end loop;

  -- Venta 2: 5B con anticipo y 18 cuotas
  update unidades set estado = 'vendida', cliente_id = cl2 where proyecto_id = pid and codigo = '5B' returning id into u;
  insert into ventas (proyecto_id, cliente_id, unidad_id, fecha, moneda, precio_total, anticipo, cuotas, indice_ajuste, condiciones)
  values (pid, cl2, u, ini + 75, 'USD', 107000, 35000, 18, 'CAC', 'Anticipo y 18 cuotas') returning id into v2;
  for k in 1..18 loop
    insert into cuotas_cliente (proyecto_id, venta_id, numero, vencimiento, moneda, monto)
    values (pid, v2, k, (ini + 75 + (k * interval '1 month'))::date, 'USD', 4000);
  end loop;

  -- Venta 3: local L1 de contado
  update unidades set estado = 'vendida', cliente_id = cl3 where proyecto_id = pid and codigo = 'L1' returning id into u;
  insert into ventas (proyecto_id, cliente_id, unidad_id, fecha, moneda, precio_total, anticipo, cuotas, condiciones)
  values (pid, cl3, u, ini + 150, 'USD', 200000, 200000, 0, 'Contado con descuento') returning id into v3;

  -- Reservas
  update unidades set estado = 'reservada', cliente_id = cl4 where proyecto_id = pid and codigo = '7A';
  update unidades set estado = 'reservada' where proyecto_id = pid and codigo = 'CO1';

  -- Cobranzas: anticipos y cuotas ya vencidas (dejamos 1 cuota vencida impaga por venta para ver la mora)
  insert into cobranzas (proyecto_id, cliente_id, fecha, medio, cuenta_tesoreria_id, moneda, monto, referencia) values
    (pid, cl1, ini + 40,  'transferencia', banco_usd, 'USD', 60000,  'Anticipo 2A'),
    (pid, cl2, ini + 75,  'transferencia', banco_usd, 'USD', 35000,  'Anticipo 5B'),
    (pid, cl3, ini + 150, 'transferencia', banco_usd, 'USD', 200000, 'Pago contado L1');
  for q in select id from cuotas_cliente where venta_id in (v1, v2) and vencimiento < hoy - 31 loop
    insert into cobranzas (proyecto_id, cliente_id, cuota_id, fecha, medio, cuenta_tesoreria_id, moneda, monto, referencia)
    select pid, v.cliente_id, c.id, c.vencimiento + 2, 'transferencia', banco_usd, 'USD', c.monto, 'Cuota ' || c.numero
    from cuotas_cliente c join ventas v on v.id = c.venta_id where c.id = q;
  end loop;
  update cuotas_cliente set estado = 'vencida' where venta_id in (v1, v2) and estado = 'pendiente' and vencimiento < hoy;

  insert into facturas_cliente (proyecto_id, cliente_id, razon_social_id, tipo, letra, punto_venta, numero, fecha, moneda, neto, iva, total) values
    (pid, cl3, rs, 'factura', 'A', 3, '00000001', ini + 150, 'USD', 181000, 19000, 200000);

  -- Prospectos (CRM)
  insert into prospectos (proyecto_id, modulo, nombre, email, telefono, origen, unidad_interes_id, responsable, prioridad, etapa, notas)
  select pid, 'desarrollo', x.n, x.e, x.t, x.o, (select id from unidades where proyecto_id = pid and codigo = x.u), 'Ventas', x.p, x.et, x.nt
  from (values
    ('Gonzalo Pérez (PRUEBA)', 'gonzalo@ejemplo.com', '341 600-0001', 'redes', '3A', 'alta', 'visita', 'Busca 3 ambientes con cochera'),
    ('Valeria Castro (PRUEBA)', 'valeria@ejemplo.com', '341 600-0002', 'portal', '4B', 'media', 'contactado', null),
    ('Estudio Contable Lima (PRUEBA)', 'lima@ejemplo.com', '341 600-0003', 'referido', '1A', 'media', 'propuesta', 'Interesado para oficina'),
    ('Tomás Herrera (PRUEBA)', 'tomas@ejemplo.com', '341 600-0004', 'cartel de obra', null, 'baja', 'nuevo', null),
    ('Natalia Ruiz (PRUEBA)', 'natalia@ejemplo.com', '341 600-0005', 'web', '8B', 'alta', 'perdido', 'Compró en otro proyecto')
  ) x(n, e, t, o, u, p, et, nt);

  -- ───────── Cashflow proyectado (próximos 6 meses) ─────────
  for k in 0..5 loop
    insert into cashflow_proyectado (proyecto_id, rubro_id, concepto, tipo, mes, moneda, monto) values
      (pid, r_estr, 'Estructura', 'egreso', (date_trunc('month', hoy) + k * interval '1 month')::date, 'ARS', 48000000 - k * 3000000),
      (pid, r_gg, 'Gastos generales', 'egreso', (date_trunc('month', hoy) + k * interval '1 month')::date, 'ARS', 6500000),
      (pid, r_ventas, 'Cuotas de clientes', 'ingreso', (date_trunc('month', hoy) + k * interval '1 month')::date, 'ARS', 16000000),
      (pid, r_aportes, 'Aportes de inversores', 'ingreso', (date_trunc('month', hoy) + k * interval '1 month')::date, 'ARS', case when k % 3 = 0 then 90000000 else 0 end);
  end loop;

  -- ───────── Contabilidad ─────────
  insert into asientos (proyecto_id, fecha, descripcion) values (pid, hoy - 30, 'Factura Hormigonera del Litoral (PRUEBA)') returning id into a1;
  insert into asiento_lineas (asiento_id, cuenta_id, centro_costo_id, debe, haber, detalle)
  select a1, id, cc_obra, 22200000, 0, 'Hormigón H-30' from cuentas_contables where codigo = '1.3.01';
  insert into asiento_lineas (asiento_id, cuenta_id, debe, haber, detalle)
  select a1, id, 0, 22200000, 'Hormigonera del Litoral' from cuentas_contables where codigo = '2.1.01';

  insert into asientos (proyecto_id, fecha, descripcion) values (pid, hoy - 32, 'Pago a Aceros Rosario (PRUEBA)') returning id into a1;
  insert into asiento_lineas (asiento_id, cuenta_id, debe, haber, detalle)
  select a1, id, 23100000, 0, 'Cancela factura 0002-00004567' from cuentas_contables where codigo = '2.1.01';
  insert into asiento_lineas (asiento_id, cuenta_id, debe, haber, detalle)
  select a1, id, 0, 22560000, 'Transferencia' from cuentas_contables where codigo = '1.1.02';
  insert into asiento_lineas (asiento_id, cuenta_id, debe, haber, detalle)
  select a1, id, 0, 540000, 'Retención Ganancias' from cuentas_contables where codigo = '2.1.03';

  insert into asientos (proyecto_id, fecha, descripcion) values (pid, ini + 5, 'Aporte Grupo Inversor Paraná (PRUEBA)') returning id into a1;
  insert into asiento_lineas (asiento_id, cuenta_id, debe, haber, detalle)
  select a1, id, 420000000, 0, 'USD 300.000 a 1.400' from cuentas_contables where codigo = '1.1.02';
  insert into asiento_lineas (asiento_id, cuenta_id, debe, haber, detalle)
  select a1, id, 0, 420000000, 'Aporte inicial' from cuentas_contables where codigo = '2.2.01';

  -- ───────── Aprobaciones ─────────
  insert into aprobacion_reglas (proyecto_id, documento, monto_desde, rol_id, orden)
  select pid, 'ordenes_compra', 10000000, id, 1 from roles where nombre ilike '%admin%' limit 1;
  insert into aprobaciones (proyecto_id, documento, documento_id, estado, comentario, perfil_id) values
    (pid, 'ordenes_compra', oc1, 'aprobado', 'OK precio según lista', adm),
    (pid, 'ordenes_compra', oc2, 'aprobado', null, adm),
    (pid, 'ordenes_pago', opg1, 'aprobado', null, adm),
    (pid, 'ordenes_pago', opg2, 'aprobado', null, adm);

  -- ───────── Otros módulos generales ─────────
  insert into bienes_uso (nombre, categoria, fecha_alta, valor_origen, vida_util_anios, ubicacion, proyecto_id) values
    ('Hormigonera 350 L (PRUEBA)', 'maquinaria', ini + 60, 4800000, 5, 'Obra Torre Parque', pid),
    ('Camioneta Hilux (PRUEBA)', 'rodados', ini - 200, 52000000, 5, 'Oficina', null);

  insert into operaciones_inmobiliarias (oficina, agente, tipo, propiedad, cliente, fecha, moneda, monto, comision_pct, comision_monto, estado)
  values ('Rosario Centro', 'Julieta Vera', 'venta', 'Depto 2 amb. Pichincha (PRUEBA)', 'Ramiro Díaz', hoy - 18, 'USD', 89000, 3, 2670, 'cerrada')
  returning id into oi;
  insert into liquidaciones (operacion_id, fecha, beneficiario, forma_pago, moneda, monto) values
    (oi, hoy - 10, 'Julieta Vera', 'Transferencia', 'USD', 1068),
    (oi, hoy - 10, 'Inmobiliaria REIMS', 'Transferencia', 'USD', 1602);
  insert into operaciones_inmobiliarias (oficina, agente, tipo, propiedad, cliente, fecha, moneda, monto, comision_pct, estado)
  values ('Rosario Centro', 'Julieta Vera', 'alquiler', 'Local Bv. Oroño (PRUEBA)', 'Café Molino', hoy - 4, 'ARS', 1200000, 5, 'en_curso');

  insert into plantillas_email (nombre, asunto, cuerpo) values
    ('Aviso de cuota (PRUEBA)', 'Vencimiento de tu cuota', 'Hola {cliente}, te recordamos que tu cuota {numero} vence el {vencimiento}.');
  insert into envios_cliente (proyecto_id, cliente_id, plantilla_id, asunto, estado)
  select pid, cl1, id, 'Vencimiento de tu cuota', 'pendiente' from plantillas_email where nombre = 'Aviso de cuota (PRUEBA)';

  insert into talonarios (razon_social_id, tipo_comprobante, punto_venta, proximo_numero) values (rs, 'Factura A', 3, 2), (rs, 'Factura B', 3, 1);
end $$;
