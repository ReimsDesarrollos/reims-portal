// Menú lateral. `permiso` oculta el enlace a quien no tenga acceso de lectura a ese módulo.
export type Enlace = { titulo: string; ruta: string; permiso: string };
export type Grupo = { titulo: string; icono: string; enlaces: Enlace[] };

export function menuProyecto(pid: string): Grupo[] {
  const p = (r: string) => `/p/${pid}/${r}`;
  return [
    { titulo: "Tableros", icono: "LayoutDashboard", enlaces: [
      { titulo: "Dashboard", ruta: `/p/${pid}`, permiso: "dashboard" },
      { titulo: "Cashflow proyectado", ruta: p("cashflow?vista=proyectado"), permiso: "cashflow" },
      { titulo: "Cashflow real", ruta: p("cashflow?vista=real"), permiso: "cashflow" },
      { titulo: "Proyectado vs real", ruta: p("cashflow?vista=comparativo"), permiso: "cashflow" },
      { titulo: "Carga de proyección", ruta: p("cashflow-proyectado"), permiso: "cashflow" },
    ] },
    { titulo: "Configuración", icono: "SlidersHorizontal", enlaces: [
      { titulo: "Información del proyecto", ruta: p("informacion"), permiso: "proyectos" },
      { titulo: "Centros de costo", ruta: p("centros-de-costo"), permiso: "proyectos" },
      { titulo: "Rubros", ruta: p("rubros"), permiso: "proyectos" },
      { titulo: "Ítems", ruta: p("items"), permiso: "proyectos" },
      { titulo: "Circuitos de aprobación", ruta: p("reglas-aprobacion"), permiso: "aprobaciones" },
      { titulo: "Equipo del proyecto", ruta: p("equipo"), permiso: "usuarios" },
    ] },
    { titulo: "Compras", icono: "ShoppingCart", enlaces: [
      { titulo: "Órdenes de pedido", ruta: p("ordenes-de-pedido"), permiso: "compras" },
      { titulo: "Listas de precios", ruta: p("listas-de-precios"), permiso: "compras" },
      { titulo: "Órdenes de compra", ruta: p("ordenes-de-compra"), permiso: "compras" },
      { titulo: "Contratos", ruta: p("contratos"), permiso: "compras" },
      { titulo: "Certificados de avance", ruta: p("certificados-de-avance"), permiso: "compras" },
    ] },
    { titulo: "Proveedores", icono: "Truck", enlaces: [
      { titulo: "Facturas y documentos", ruta: p("documentos"), permiso: "proveedores" },
      { titulo: "Cuentas corrientes", ruta: p("cuentas-corrientes/proveedores"), permiso: "proveedores" },
      { titulo: "Órdenes de pago", ruta: p("ordenes-de-pago"), permiso: "pagos" },
      { titulo: "Comprobantes de pago", ruta: p("pagos"), permiso: "pagos" },
      { titulo: "Retenciones", ruta: p("retenciones"), permiso: "pagos" },
    ] },
    { titulo: "Gestión de obra", icono: "HardHat", enlaces: [
      { titulo: "Tabla presupuestal", ruta: p("presupuesto"), permiso: "obra" },
      { titulo: "Cronograma (Gantt)", ruta: p("cronograma"), permiso: "obra" },
      { titulo: "Tareas del cronograma", ruta: p("tareas-de-obra"), permiso: "obra" },
      { titulo: "Almacenes", ruta: p("almacenes"), permiso: "stock" },
      { titulo: "Movimientos de stock", ruta: p("movimientos-de-stock"), permiso: "stock" },
      { titulo: "Existencias", ruta: p("existencias"), permiso: "stock" },
    ] },
    { titulo: "Tareas y comercial", icono: "ListChecks", enlaces: [
      { titulo: "Tareas", ruta: p("tareas"), permiso: "tareas" },
      { titulo: "Calendario", ruta: p("calendario"), permiso: "tareas" },
      { titulo: "Eventos", ruta: p("eventos"), permiso: "tareas" },
      { titulo: "Prospectos", ruta: p("prospectos"), permiso: "comercial" },
      { titulo: "Unidades", ruta: p("unidades"), permiso: "comercial" },
    ] },
    { titulo: "Clientes", icono: "Users", enlaces: [
      { titulo: "Ventas y planes de pago", ruta: p("ventas"), permiso: "clientes" },
      { titulo: "Cuentas corrientes", ruta: p("cuentas-corrientes/clientes"), permiso: "clientes" },
      { titulo: "Facturas", ruta: p("facturas-clientes"), permiso: "clientes" },
      { titulo: "Cobranzas", ruta: p("cobranzas"), permiso: "clientes" },
      { titulo: "Reporte de cobranzas", ruta: p("reporte-cobranzas"), permiso: "clientes" },
      { titulo: "Centro de envíos", ruta: p("centro-de-envios"), permiso: "clientes" },
    ] },
    { titulo: "Inversores", icono: "TrendingUp", enlaces: [
      { titulo: "Aportes y retiros", ruta: p("movimientos-inversores"), permiso: "inversores" },
      { titulo: "Cuentas corrientes", ruta: p("cuentas-corrientes/inversores"), permiso: "inversores" },
    ] },
    { titulo: "Tesorería", icono: "Landmark", enlaces: [
      { titulo: "Operaciones", ruta: p("movimientos-tesoreria"), permiso: "tesoreria" },
      { titulo: "Disponibilidades", ruta: p("disponibilidades"), permiso: "tesoreria" },
      { titulo: "Cheques", ruta: p("cheques"), permiso: "tesoreria" },
    ] },
    { titulo: "Contabilidad", icono: "BookOpen", enlaces: [
      { titulo: "Asientos", ruta: p("asientos"), permiso: "contabilidad" },
      { titulo: "Libro diario", ruta: p("contabilidad/libro-diario"), permiso: "contabilidad" },
      { titulo: "Mayor por cuenta", ruta: p("contabilidad/mayor"), permiso: "contabilidad" },
      { titulo: "Sumas y saldos", ruta: p("contabilidad/sumas-y-saldos"), permiso: "contabilidad" },
      { titulo: "Balance", ruta: p("contabilidad/balance"), permiso: "contabilidad" },
      { titulo: "Estado de resultados", ruta: p("contabilidad/resultados"), permiso: "contabilidad" },
    ] },
  ];
}

export const menuGeneral: Grupo[] = [
  { titulo: "Vista general", icono: "Building2", enlaces: [
    { titulo: "Proyectos", ruta: "/", permiso: "proyectos" },
    { titulo: "Dashboard consolidado", ruta: "/g/dashboard", permiso: "dashboard" },
    { titulo: "Aprobaciones pendientes", ruta: "/g/aprobaciones", permiso: "aprobaciones" },
    { titulo: "Disponibilidades", ruta: "/g/disponibilidades", permiso: "tesoreria" },
  ] },
  { titulo: "Maestros", icono: "Contact", enlaces: [
    { titulo: "Proveedores", ruta: "/g/proveedores", permiso: "proveedores" },
    { titulo: "Clientes", ruta: "/g/clientes", permiso: "clientes" },
    { titulo: "Inversores", ruta: "/g/inversores", permiso: "inversores" },
    { titulo: "Unidades (todas)", ruta: "/g/unidades", permiso: "comercial" },
    { titulo: "Bienes de uso", ruta: "/g/bienes-de-uso", permiso: "bienes_uso" },
  ] },
  { titulo: "Inmobiliaria", icono: "Home", enlaces: [
    { titulo: "Operaciones y liquidaciones", ruta: "/g/operaciones-inmobiliarias", permiso: "inmobiliaria" },
    { titulo: "Prospectos", ruta: "/g/prospectos-inmobiliaria", permiso: "inmobiliaria" },
  ] },
  { titulo: "Configuración", icono: "Settings", enlaces: [
    { titulo: "Cajas, bancos y tarjetas", ruta: "/g/cuentas-tesoreria", permiso: "tesoreria" },
    { titulo: "Razones sociales", ruta: "/g/razones-sociales", permiso: "configuracion" },
    { titulo: "Plantilla de rubros", ruta: "/g/rubros-generales", permiso: "configuracion" },
    { titulo: "Índices de ajuste", ruta: "/g/indices", permiso: "configuracion" },
    { titulo: "Talonarios", ruta: "/g/talonarios", permiso: "configuracion" },
    { titulo: "Plantillas de email", ruta: "/g/plantillas-email", permiso: "configuracion" },
    { titulo: "Plan de cuentas", ruta: "/g/plan-de-cuentas", permiso: "contabilidad" },
    { titulo: "Usuarios", ruta: "/g/usuarios", permiso: "usuarios" },
    { titulo: "Roles y permisos", ruta: "/g/roles", permiso: "usuarios" },
  ] },
];
