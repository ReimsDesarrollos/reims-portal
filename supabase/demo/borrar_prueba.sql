-- Borra TODO lo creado por proyecto_prueba.sql (registros marcados "PRUEBA").
do $$
declare pids uuid[];
begin
  select array_agg(id) into pids from proyectos where nombre like '%(PRUEBA)%';
  delete from asientos where proyecto_id = any(pids);
  delete from movimientos_tesoreria where proyecto_id = any(pids)
     or cuenta_id in (select id from cuentas_tesoreria where nombre like '%(PRUEBA)%');
  delete from cheques where proyecto_id = any(pids);
  delete from bienes_uso where proyecto_id = any(pids) or nombre like '%(PRUEBA)%';
  delete from aprobaciones where proyecto_id = any(pids);
  delete from retenciones where proyecto_id = any(pids);
  delete from pagos_proveedor where proyecto_id = any(pids);
  delete from ordenes_pago where proyecto_id = any(pids);
  delete from documentos_proveedor where proyecto_id = any(pids);
  delete from certificados_avance where proyecto_id = any(pids);
  delete from contratos where proyecto_id = any(pids);
  delete from ordenes_compra where proyecto_id = any(pids);
  delete from listas_precios where proyecto_id = any(pids);
  delete from ordenes_pedido where proyecto_id = any(pids);
  delete from stock_movimientos where proyecto_id = any(pids);
  delete from almacenes where proyecto_id = any(pids);
  delete from presupuesto_partidas where proyecto_id = any(pids);
  delete from cobranzas where proyecto_id = any(pids);
  delete from facturas_cliente where proyecto_id = any(pids);
  delete from ventas where proyecto_id = any(pids);
  delete from prospectos where proyecto_id = any(pids);
  delete from unidades where proyecto_id = any(pids);
  delete from movimientos_inversor where proyecto_id = any(pids);
  delete from cashflow_proyectado where proyecto_id = any(pids);
  delete from cronograma_tareas where proyecto_id = any(pids);
  delete from envios_cliente where proyecto_id = any(pids);
  delete from items where proyecto_id = any(pids);
  delete from proyectos where id = any(pids);
  delete from operaciones_inmobiliarias where propiedad like '%(PRUEBA)%';
  delete from envios_cliente where cliente_id in (select id from clientes where nombre like '%(PRUEBA)%');
  delete from plantillas_email where nombre like '%(PRUEBA)%';
  delete from indices where nombre like '%(PRUEBA)%';
  delete from cuentas_tesoreria where nombre like '%(PRUEBA)%';
  delete from talonarios where razon_social_id in (select id from razones_sociales where nombre like '%(PRUEBA)%');
  delete from razones_sociales where nombre like '%(PRUEBA)%';
  delete from proveedores where razon_social like '%(PRUEBA)%';
  delete from clientes where nombre like '%(PRUEBA)%';
  delete from inversores where nombre like '%(PRUEBA)%';
end $$;
