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
