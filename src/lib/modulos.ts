// Registro de módulos: cada entidad define su tabla, campos y columnas.
// Las pantallas genéricas de listado, alta y edición se arman a partir de esta configuración.

export type TipoCampo =
  | "texto"
  | "textoLargo"
  | "numero"
  | "dinero"
  | "fecha"
  | "opcion"
  | "ref"
  | "booleano"
  | "email";

export type Referencia = {
  tabla: string;
  etiqueta: string; // columna a mostrar
  porProyecto?: "estricto" | "conPlantillas"; // filtra por el proyecto actual
  filtro?: Record<string, string>;
};

export type Campo = {
  nombre: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido?: boolean;
  opciones?: string[];
  ref?: Referencia;
  ayuda?: string;
  soloLectura?: boolean; // calculado por la base (no se envía)
};

export type Hijo = {
  tabla: string;
  fk: string;
  titulo: string;
  campos: Campo[];
  totalizar?: { columnaHijo: string; columnaPadre: string }; // suma hijos en el padre
};

export type Accion = {
  etiqueta: string;
  set: Record<string, string>;
  visibleSi?: Record<string, string[]>;
  permiso?: "editar" | "aprobar";
};

export type Modulo = {
  slug: string;
  titulo: string;
  singular: string;
  tabla: string;
  permiso: string;
  ambito: "proyecto" | "general";
  campos: Campo[];
  columnas: string[];
  orden?: { columna: string; asc?: boolean };
  hijos?: Hijo[];
  acciones?: Accion[];
  filtroFijo?: Record<string, string>;
  descripcion?: string;
  aprobable?: boolean; // registra aprobaciones
};

const MONEDAS = ["ARS", "USD"];
const IVA = ["Responsable inscripto", "Monotributo", "Exento", "Consumidor final"];
const ref = (tabla: string, etiqueta: string, porProyecto?: Referencia["porProyecto"], filtro?: Record<string, string>): Referencia => ({ tabla, etiqueta, porProyecto, filtro });

const cRubro: Campo = { nombre: "rubro_id", etiqueta: "Rubro", tipo: "ref", ref: ref("rubros", "nombre", "conPlantillas") };
const cCentro: Campo = { nombre: "centro_costo_id", etiqueta: "Centro de costo", tipo: "ref", ref: ref("centros_costo", "nombre", "conPlantillas") };
const cItem: Campo = { nombre: "item_id", etiqueta: "Ítem", tipo: "ref", ref: ref("items", "nombre", "conPlantillas") };
const cProveedor: Campo = { nombre: "proveedor_id", etiqueta: "Proveedor", tipo: "ref", requerido: true, ref: ref("proveedores", "razon_social") };
const cCliente: Campo = { nombre: "cliente_id", etiqueta: "Cliente", tipo: "ref", requerido: true, ref: ref("clientes", "nombre") };
const cMoneda: Campo = { nombre: "moneda", etiqueta: "Moneda", tipo: "opcion", opciones: MONEDAS, requerido: true };
const cFecha: Campo = { nombre: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true };
const cCuenta: Campo = { nombre: "cuenta_tesoreria_id", etiqueta: "Caja / banco", tipo: "ref", ref: ref("cuentas_tesoreria", "nombre") };
const cRazon: Campo = { nombre: "razon_social_id", etiqueta: "Razón social", tipo: "ref", ref: ref("razones_sociales", "nombre") };
const MEDIOS = ["transferencia", "efectivo", "cheque", "echeq", "tarjeta"];

export const MODULOS: Modulo[] = [
  // ───────────── Configuración del proyecto ─────────────
  {
    slug: "centros-de-costo", titulo: "Centros de costo", singular: "centro de costo", tabla: "centros_costo",
    permiso: "proyectos", ambito: "proyecto", columnas: ["codigo", "nombre"], orden: { columna: "codigo", asc: true },
    campos: [
      { nombre: "codigo", etiqueta: "Código", tipo: "texto" },
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
    ],
  },
  {
    slug: "rubros", titulo: "Rubros", singular: "rubro", tabla: "rubros", permiso: "proyectos", ambito: "proyecto",
    columnas: ["codigo", "nombre", "tipo"], orden: { columna: "codigo", asc: true },
    descripcion: "Rubros propios del proyecto. Los rubros generales (plantilla) también están disponibles.",
    campos: [
      { nombre: "codigo", etiqueta: "Código", tipo: "texto" },
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["egreso", "ingreso"], requerido: true },
    ],
  },
  {
    slug: "items", titulo: "Ítems", singular: "ítem", tabla: "items", permiso: "proyectos", ambito: "proyecto",
    columnas: ["codigo", "nombre", "rubro_id", "unidad"], orden: { columna: "codigo", asc: true },
    campos: [
      { nombre: "codigo", etiqueta: "Código", tipo: "texto" },
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      cRubro,
      { nombre: "unidad", etiqueta: "Unidad", tipo: "texto", ayuda: "m², m³, kg, gl, u..." },
    ],
  },
  {
    slug: "reglas-aprobacion", titulo: "Circuitos de aprobación", singular: "regla", tabla: "aprobacion_reglas",
    permiso: "aprobaciones", ambito: "proyecto", columnas: ["documento", "monto_desde", "rol_id", "orden"],
    descripcion: "Qué rol debe aprobar cada tipo de documento a partir de qué monto.",
    campos: [
      { nombre: "documento", etiqueta: "Documento", tipo: "opcion", requerido: true, opciones: ["ordenes_pedido", "ordenes_compra", "ordenes_pago", "certificados_avance"] },
      { nombre: "monto_desde", etiqueta: "Desde monto", tipo: "dinero" },
      { nombre: "rol_id", etiqueta: "Rol que aprueba", tipo: "ref", ref: ref("roles", "nombre") },
      { nombre: "orden", etiqueta: "Orden", tipo: "numero" },
    ],
  },

  // ───────────── Compras ─────────────
  {
    slug: "ordenes-de-pedido", titulo: "Órdenes de pedido", singular: "orden de pedido", tabla: "ordenes_pedido",
    permiso: "compras", ambito: "proyecto", columnas: ["numero", "fecha", "solicitante", "descripcion", "estado"],
    orden: { columna: "numero" }, aprobable: true,
    campos: [
      { nombre: "numero", etiqueta: "N°", tipo: "numero", soloLectura: true },
      cFecha,
      { nombre: "solicitante", etiqueta: "Solicitante", tipo: "texto" },
      { nombre: "descripcion", etiqueta: "Descripción", tipo: "textoLargo" },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["pendiente", "aprobada", "rechazada", "comprada"] },
    ],
    hijos: [{
      tabla: "ordenes_pedido_items", fk: "orden_pedido_id", titulo: "Materiales pedidos",
      campos: [cItem, { nombre: "descripcion", etiqueta: "Descripción", tipo: "texto" }, { nombre: "cantidad", etiqueta: "Cantidad", tipo: "numero", requerido: true }, { nombre: "unidad", etiqueta: "Unidad", tipo: "texto" }],
    }],
    acciones: [
      { etiqueta: "Aprobar", set: { estado: "aprobada" }, visibleSi: { estado: ["pendiente"] }, permiso: "aprobar" },
      { etiqueta: "Rechazar", set: { estado: "rechazada" }, visibleSi: { estado: ["pendiente"] }, permiso: "aprobar" },
    ],
  },
  {
    slug: "listas-de-precios", titulo: "Listas de precios", singular: "lista de precios", tabla: "listas_precios",
    permiso: "compras", ambito: "proyecto", columnas: ["nombre", "proveedor_id", "vigencia_desde", "vigencia_hasta", "moneda"],
    campos: [
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      { ...cProveedor, requerido: false },
      { nombre: "vigencia_desde", etiqueta: "Vigente desde", tipo: "fecha" },
      { nombre: "vigencia_hasta", etiqueta: "Vigente hasta", tipo: "fecha" },
      cMoneda,
    ],
    hijos: [{
      tabla: "listas_precios_items", fk: "lista_precios_id", titulo: "Precios",
      campos: [cItem, { nombre: "descripcion", etiqueta: "Descripción", tipo: "texto" }, { nombre: "unidad", etiqueta: "Unidad", tipo: "texto" }, { nombre: "precio", etiqueta: "Precio", tipo: "dinero", requerido: true }],
    }],
  },
  {
    slug: "ordenes-de-compra", titulo: "Órdenes de compra", singular: "orden de compra", tabla: "ordenes_compra",
    permiso: "compras", ambito: "proyecto", columnas: ["numero", "fecha", "proveedor_id", "rubro_id", "total", "moneda", "estado"],
    orden: { columna: "numero" }, aprobable: true,
    campos: [
      { nombre: "numero", etiqueta: "N°", tipo: "numero", soloLectura: true },
      cFecha, cProveedor,
      { nombre: "orden_pedido_id", etiqueta: "Orden de pedido", tipo: "ref", ref: ref("ordenes_pedido", "numero", "estricto") },
      cRubro, cCentro, cMoneda,
      { nombre: "condicion_pago", etiqueta: "Condición de pago", tipo: "texto", ayuda: "Ej.: 30 días fecha factura" },
      { nombre: "total", etiqueta: "Total", tipo: "dinero", soloLectura: true },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["borrador", "pendiente_aprobacion", "aprobada", "rechazada", "cerrada"] },
      { nombre: "observaciones", etiqueta: "Observaciones", tipo: "textoLargo" },
    ],
    hijos: [{
      tabla: "ordenes_compra_items", fk: "orden_compra_id", titulo: "Ítems",
      totalizar: { columnaHijo: "subtotal", columnaPadre: "total" },
      campos: [cItem, { nombre: "descripcion", etiqueta: "Descripción", tipo: "texto" }, { nombre: "cantidad", etiqueta: "Cantidad", tipo: "numero", requerido: true }, { nombre: "unidad", etiqueta: "Unidad", tipo: "texto" }, { nombre: "precio_unitario", etiqueta: "Precio unitario", tipo: "dinero", requerido: true }, { nombre: "subtotal", etiqueta: "Subtotal", tipo: "dinero", soloLectura: true }],
    }],
    acciones: [
      { etiqueta: "Enviar a aprobación", set: { estado: "pendiente_aprobacion" }, visibleSi: { estado: ["borrador"] }, permiso: "editar" },
      { etiqueta: "Aprobar", set: { estado: "aprobada" }, visibleSi: { estado: ["pendiente_aprobacion"] }, permiso: "aprobar" },
      { etiqueta: "Rechazar", set: { estado: "rechazada" }, visibleSi: { estado: ["pendiente_aprobacion"] }, permiso: "aprobar" },
      { etiqueta: "Cerrar", set: { estado: "cerrada" }, visibleSi: { estado: ["aprobada"] }, permiso: "editar" },
    ],
  },
  {
    slug: "contratos", titulo: "Contratos", singular: "contrato", tabla: "contratos", permiso: "compras", ambito: "proyecto",
    columnas: ["numero", "tipo", "proveedor_id", "cliente_id", "objeto", "monto", "moneda", "estado"],
    campos: [
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["proveedor", "cliente"], requerido: true },
      { ...cProveedor, requerido: false },
      { ...cCliente, requerido: false },
      { nombre: "numero", etiqueta: "Número", tipo: "texto" },
      { nombre: "objeto", etiqueta: "Objeto", tipo: "texto", requerido: true },
      cFecha, cMoneda,
      { nombre: "monto", etiqueta: "Monto", tipo: "dinero", requerido: true },
      { nombre: "indice_ajuste", etiqueta: "Índice de ajuste", tipo: "texto", ayuda: "CAC, UVA, fijo..." },
      { nombre: "anticipo_pct", etiqueta: "Anticipo %", tipo: "numero" },
      { nombre: "fondo_reparo_pct", etiqueta: "Fondo de reparo %", tipo: "numero" },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["vigente", "finalizado", "rescindido"] },
    ],
    hijos: [{
      tabla: "contratos_adicionales", fk: "contrato_id", titulo: "Adicionales y economías",
      campos: [{ nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["adicional", "economia"], requerido: true }, { nombre: "descripcion", etiqueta: "Descripción", tipo: "texto" }, { nombre: "monto", etiqueta: "Monto", tipo: "dinero", requerido: true }, { nombre: "fecha", etiqueta: "Fecha", tipo: "fecha" }],
    }],
  },
  {
    slug: "certificados-de-avance", titulo: "Certificados de avance", singular: "certificado", tabla: "certificados_avance",
    permiso: "compras", ambito: "proyecto", columnas: ["contrato_id", "numero", "periodo", "avance_pct", "monto", "estado"], aprobable: true,
    campos: [
      { nombre: "contrato_id", etiqueta: "Contrato", tipo: "ref", requerido: true, ref: ref("contratos", "objeto", "estricto") },
      { nombre: "numero", etiqueta: "N° de certificado", tipo: "numero" },
      { nombre: "periodo", etiqueta: "Período", tipo: "fecha", requerido: true },
      { nombre: "avance_pct", etiqueta: "Avance del período %", tipo: "numero" },
      { nombre: "monto", etiqueta: "Monto", tipo: "dinero", requerido: true },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["pendiente_aprobacion", "aprobado", "rechazado", "facturado"] },
    ],
    acciones: [
      { etiqueta: "Aprobar", set: { estado: "aprobado" }, visibleSi: { estado: ["pendiente_aprobacion"] }, permiso: "aprobar" },
      { etiqueta: "Rechazar", set: { estado: "rechazado" }, visibleSi: { estado: ["pendiente_aprobacion"] }, permiso: "aprobar" },
    ],
  },

  // ───────────── Proveedores ─────────────
  {
    slug: "documentos", titulo: "Facturas y documentos", singular: "documento", tabla: "documentos_proveedor",
    permiso: "proveedores", ambito: "proyecto", columnas: ["fecha", "proveedor_id", "tipo", "numero", "vencimiento", "total", "moneda", "estado"],
    descripcion: "Facturas, notas de crédito y débito, remitos y certificados de proveedores.",
    campos: [
      cProveedor,
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["factura", "nota_credito", "nota_debito", "remito", "certificado"], requerido: true },
      { nombre: "letra", etiqueta: "Letra", tipo: "opcion", opciones: ["A", "B", "C", "M", "X"] },
      { nombre: "numero", etiqueta: "Número", tipo: "texto", ayuda: "0001-00001234" },
      cFecha,
      { nombre: "vencimiento", etiqueta: "Vencimiento", tipo: "fecha" },
      { nombre: "orden_compra_id", etiqueta: "Orden de compra", tipo: "ref", ref: ref("ordenes_compra", "numero", "estricto") },
      cRubro, cCentro, cMoneda,
      { nombre: "neto", etiqueta: "Neto gravado", tipo: "dinero" },
      { nombre: "iva", etiqueta: "IVA", tipo: "dinero" },
      { nombre: "percepciones", etiqueta: "Percepciones", tipo: "dinero" },
      { nombre: "total", etiqueta: "Total", tipo: "dinero", requerido: true },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["pendiente", "parcial", "pagado", "anulado"] },
      { nombre: "archivo_url", etiqueta: "Link al archivo", tipo: "texto" },
    ],
  },
  {
    slug: "ordenes-de-pago", titulo: "Órdenes de pago", singular: "orden de pago", tabla: "ordenes_pago", permiso: "pagos",
    ambito: "proyecto", columnas: ["numero", "fecha", "proveedor_id", "total", "moneda", "estado"], orden: { columna: "numero" }, aprobable: true,
    campos: [
      { nombre: "numero", etiqueta: "N°", tipo: "numero", soloLectura: true },
      cFecha, cProveedor, cMoneda,
      { nombre: "total", etiqueta: "Total", tipo: "dinero", soloLectura: true },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["pendiente_aprobacion", "aprobada", "pagada", "rechazada"] },
      { nombre: "observaciones", etiqueta: "Observaciones", tipo: "textoLargo" },
    ],
    hijos: [{
      tabla: "ordenes_pago_documentos", fk: "orden_pago_id", titulo: "Documentos que cancela",
      totalizar: { columnaHijo: "monto", columnaPadre: "total" },
      campos: [{ nombre: "documento_id", etiqueta: "Documento", tipo: "ref", requerido: true, ref: ref("documentos_proveedor", "numero", "estricto") }, { nombre: "monto", etiqueta: "Monto a pagar", tipo: "dinero", requerido: true }],
    }],
    acciones: [
      { etiqueta: "Aprobar", set: { estado: "aprobada" }, visibleSi: { estado: ["pendiente_aprobacion"] }, permiso: "aprobar" },
      { etiqueta: "Rechazar", set: { estado: "rechazada" }, visibleSi: { estado: ["pendiente_aprobacion"] }, permiso: "aprobar" },
      { etiqueta: "Marcar pagada", set: { estado: "pagada" }, visibleSi: { estado: ["aprobada"] }, permiso: "editar" },
    ],
  },
  {
    slug: "pagos", titulo: "Comprobantes de pago", singular: "pago", tabla: "pagos_proveedor", permiso: "pagos", ambito: "proyecto",
    columnas: ["fecha", "proveedor_id", "medio", "cuenta_tesoreria_id", "monto", "retenciones", "moneda"],
    descripcion: "Pagos a proveedores. Al registrar uno se descuenta de la caja o banco elegido.",
    campos: [
      cFecha, cProveedor,
      { nombre: "orden_pago_id", etiqueta: "Orden de pago", tipo: "ref", ref: ref("ordenes_pago", "numero", "estricto") },
      { nombre: "medio", etiqueta: "Medio", tipo: "opcion", opciones: MEDIOS, requerido: true },
      cCuenta, cMoneda,
      { nombre: "monto", etiqueta: "Monto neto pagado", tipo: "dinero", requerido: true },
      { nombre: "retenciones", etiqueta: "Retenciones practicadas", tipo: "dinero" },
      { nombre: "es_a_cuenta", etiqueta: "Pago a cuenta", tipo: "booleano" },
      { nombre: "referencia", etiqueta: "Referencia", tipo: "texto" },
    ],
  },
  {
    slug: "retenciones", titulo: "Certificados de retención", singular: "retención", tabla: "retenciones", permiso: "pagos",
    ambito: "proyecto", columnas: ["fecha", "sujeto", "proveedor_id", "cliente_id", "impuesto", "numero_certificado", "monto"],
    campos: [
      { nombre: "sujeto", etiqueta: "Tipo", tipo: "opcion", opciones: ["proveedor", "cliente"], requerido: true, ayuda: "proveedor = practicada · cliente = sufrida" },
      { ...cProveedor, requerido: false }, { ...cCliente, requerido: false },
      { nombre: "impuesto", etiqueta: "Impuesto", tipo: "opcion", opciones: ["Ganancias", "IVA", "IIBB", "SUSS"], requerido: true },
      { nombre: "numero_certificado", etiqueta: "N° certificado", tipo: "texto" },
      cFecha,
      { nombre: "base_imponible", etiqueta: "Base imponible", tipo: "dinero" },
      { nombre: "monto", etiqueta: "Monto retenido", tipo: "dinero", requerido: true },
    ],
  },

  // ───────────── Gestión de obra ─────────────
  {
    slug: "presupuesto", titulo: "Tabla presupuestal", singular: "partida", tabla: "presupuesto_partidas", permiso: "obra",
    ambito: "proyecto", columnas: ["rubro_id", "descripcion", "unidad", "cantidad", "precio_unitario", "total", "es_base0"],
    orden: { columna: "rubro_id", asc: true },
    descripcion: "Presupuesto base 0 y partidas presupuestarias del proyecto.",
    campos: [
      cRubro, cItem,
      { nombre: "descripcion", etiqueta: "Descripción", tipo: "texto", requerido: true },
      { nombre: "unidad", etiqueta: "Unidad", tipo: "texto" },
      { nombre: "cantidad", etiqueta: "Cantidad", tipo: "numero", requerido: true },
      { nombre: "precio_unitario", etiqueta: "Precio unitario", tipo: "dinero", requerido: true },
      { nombre: "total", etiqueta: "Total", tipo: "dinero", soloLectura: true },
      { nombre: "es_base0", etiqueta: "Es base 0", tipo: "booleano" },
    ],
  },
  {
    slug: "tareas-de-obra", titulo: "Tareas del cronograma", singular: "tarea de obra", tabla: "cronograma_tareas", permiso: "obra",
    ambito: "proyecto", columnas: ["orden", "nombre", "rubro_id", "inicio", "fin", "avance_pct", "responsable"], orden: { columna: "orden", asc: true },
    campos: [
      { nombre: "orden", etiqueta: "Orden", tipo: "numero" },
      { nombre: "nombre", etiqueta: "Tarea", tipo: "texto", requerido: true },
      cRubro,
      { nombre: "inicio", etiqueta: "Inicio", tipo: "fecha", requerido: true },
      { nombre: "fin", etiqueta: "Fin", tipo: "fecha", requerido: true },
      { nombre: "avance_pct", etiqueta: "Avance %", tipo: "numero" },
      { nombre: "depende_de", etiqueta: "Depende de", tipo: "ref", ref: ref("cronograma_tareas", "nombre", "estricto") },
      { nombre: "responsable", etiqueta: "Responsable", tipo: "texto" },
    ],
  },
  {
    slug: "almacenes", titulo: "Almacenes", singular: "almacén", tabla: "almacenes", permiso: "stock", ambito: "proyecto",
    columnas: ["nombre", "ubicacion"],
    campos: [{ nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true }, { nombre: "ubicacion", etiqueta: "Ubicación", tipo: "texto" }],
  },
  {
    slug: "movimientos-de-stock", titulo: "Movimientos de stock", singular: "movimiento", tabla: "stock_movimientos", permiso: "stock",
    ambito: "proyecto", columnas: ["fecha", "almacen_id", "item_id", "tipo", "cantidad", "referencia"],
    campos: [
      cFecha,
      { nombre: "almacen_id", etiqueta: "Almacén", tipo: "ref", requerido: true, ref: ref("almacenes", "nombre", "estricto") },
      { ...cItem, requerido: true },
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["ingreso", "egreso", "ajuste"], requerido: true },
      { nombre: "cantidad", etiqueta: "Cantidad", tipo: "numero", requerido: true },
      { nombre: "referencia", etiqueta: "Referencia", tipo: "texto", ayuda: "Remito, vale de consumo..." },
    ],
  },

  // ───────────── Tareas y comercial ─────────────
  {
    slug: "tareas", titulo: "Tareas", singular: "tarea", tabla: "tareas", permiso: "tareas", ambito: "proyecto",
    columnas: ["titulo", "responsable", "prioridad", "estado", "vencimiento"], orden: { columna: "vencimiento", asc: true },
    campos: [
      { nombre: "titulo", etiqueta: "Título", tipo: "texto", requerido: true },
      { nombre: "descripcion", etiqueta: "Descripción", tipo: "textoLargo" },
      { nombre: "responsable", etiqueta: "Responsable", tipo: "texto" },
      { nombre: "prioridad", etiqueta: "Prioridad", tipo: "opcion", opciones: ["alta", "media", "baja"] },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["pendiente", "en_curso", "hecha"] },
      { nombre: "vencimiento", etiqueta: "Vencimiento", tipo: "fecha" },
    ],
  },
  {
    slug: "eventos", titulo: "Eventos", singular: "evento", tabla: "eventos", permiso: "tareas", ambito: "proyecto",
    columnas: ["fecha", "hora", "titulo"], orden: { columna: "fecha", asc: true },
    campos: [
      { nombre: "titulo", etiqueta: "Título", tipo: "texto", requerido: true },
      { nombre: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true },
      { nombre: "hora", etiqueta: "Hora", tipo: "texto", ayuda: "HH:MM" },
      { nombre: "descripcion", etiqueta: "Descripción", tipo: "textoLargo" },
    ],
  },
  {
    slug: "unidades", titulo: "Unidades", singular: "unidad", tabla: "unidades", permiso: "comercial", ambito: "proyecto",
    columnas: ["codigo", "tipo", "piso", "ambientes", "m2_totales", "precio_lista", "moneda", "estado", "cliente_id"], orden: { columna: "codigo", asc: true },
    descripcion: "Unidades funcionales, superficies y lista de precios del proyecto.",
    campos: [
      { nombre: "codigo", etiqueta: "Unidad", tipo: "texto", requerido: true, ayuda: "Ej.: 3B" },
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["departamento", "cochera", "local", "oficina", "baulera"], requerido: true },
      { nombre: "piso", etiqueta: "Piso", tipo: "texto" },
      { nombre: "ambientes", etiqueta: "Ambientes", tipo: "numero" },
      { nombre: "m2_cubiertos", etiqueta: "m² cubiertos", tipo: "numero" },
      { nombre: "m2_totales", etiqueta: "m² totales", tipo: "numero" },
      cMoneda,
      { nombre: "precio_lista", etiqueta: "Precio de lista", tipo: "dinero" },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["disponible", "reservada", "vendida", "alquilada"] },
      { ...cCliente, requerido: false },
    ],
  },
  {
    slug: "prospectos", titulo: "Prospectos", singular: "prospecto", tabla: "prospectos", permiso: "comercial", ambito: "proyecto",
    columnas: ["nombre", "telefono", "origen", "unidad_interes_id", "responsable", "prioridad", "etapa"],
    filtroFijo: { modulo: "desarrollo" },
    campos: [
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      { nombre: "email", etiqueta: "Email", tipo: "email" },
      { nombre: "telefono", etiqueta: "Teléfono", tipo: "texto" },
      { nombre: "origen", etiqueta: "Origen", tipo: "opcion", opciones: ["web", "redes", "referido", "cartel de obra", "portal", "otro"] },
      { nombre: "unidad_interes_id", etiqueta: "Unidad de interés", tipo: "ref", ref: ref("unidades", "codigo", "estricto") },
      { nombre: "responsable", etiqueta: "Responsable", tipo: "texto" },
      { nombre: "prioridad", etiqueta: "Prioridad", tipo: "opcion", opciones: ["alta", "media", "baja"] },
      { nombre: "etapa", etiqueta: "Etapa", tipo: "opcion", opciones: ["nuevo", "contactado", "visita", "propuesta", "ganado", "perdido"] },
      { nombre: "notas", etiqueta: "Notas", tipo: "textoLargo" },
    ],
  },

  // ───────────── Clientes ─────────────
  {
    slug: "ventas", titulo: "Ventas y planes de pago", singular: "venta", tabla: "ventas", permiso: "clientes", ambito: "proyecto",
    columnas: ["fecha", "cliente_id", "unidad_id", "precio_total", "anticipo", "cuotas", "moneda"],
    descripcion: "Boletos de compraventa. Las cuotas se cargan dentro de cada venta.",
    campos: [
      cCliente,
      { nombre: "unidad_id", etiqueta: "Unidad", tipo: "ref", ref: ref("unidades", "codigo", "estricto") },
      cFecha, cMoneda,
      { nombre: "precio_total", etiqueta: "Precio total", tipo: "dinero", requerido: true },
      { nombre: "anticipo", etiqueta: "Anticipo", tipo: "dinero" },
      { nombre: "cuotas", etiqueta: "Cantidad de cuotas", tipo: "numero" },
      { nombre: "indice_ajuste", etiqueta: "Índice de ajuste", tipo: "texto", ayuda: "CAC, UVA, fijo..." },
      { nombre: "condiciones", etiqueta: "Condiciones", tipo: "textoLargo" },
    ],
    hijos: [{
      tabla: "cuotas_cliente", fk: "venta_id", titulo: "Cuotas",
      campos: [{ nombre: "numero", etiqueta: "N°", tipo: "numero", requerido: true }, { nombre: "vencimiento", etiqueta: "Vencimiento", tipo: "fecha", requerido: true }, { nombre: "moneda", etiqueta: "Moneda", tipo: "opcion", opciones: MONEDAS, requerido: true }, { nombre: "monto", etiqueta: "Monto", tipo: "dinero", requerido: true }, { nombre: "ajuste", etiqueta: "Ajuste", tipo: "dinero" }, { nombre: "bonificacion", etiqueta: "Bonificación", tipo: "dinero" }, { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["pendiente", "pagada", "vencida"] }],
    }],
  },
  {
    slug: "facturas-clientes", titulo: "Facturas a clientes", singular: "factura", tabla: "facturas_cliente", permiso: "clientes",
    ambito: "proyecto", columnas: ["fecha", "cliente_id", "tipo", "letra", "numero", "total", "moneda", "cae"],
    descripcion: "Registro de facturación. La emisión electrónica con CAE se conecta a ARCA (AFIP) en una etapa siguiente.",
    campos: [
      cCliente, cRazon,
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["factura", "nota_credito", "nota_debito"], requerido: true },
      { nombre: "letra", etiqueta: "Letra", tipo: "opcion", opciones: ["A", "B", "C"] },
      { nombre: "punto_venta", etiqueta: "Punto de venta", tipo: "numero" },
      { nombre: "numero", etiqueta: "Número", tipo: "texto" },
      cFecha, cMoneda,
      { nombre: "neto", etiqueta: "Neto", tipo: "dinero" },
      { nombre: "iva", etiqueta: "IVA", tipo: "dinero" },
      { nombre: "total", etiqueta: "Total", tipo: "dinero", requerido: true },
      { nombre: "cae", etiqueta: "CAE", tipo: "texto" },
      { nombre: "cae_vencimiento", etiqueta: "Vto. CAE", tipo: "fecha" },
    ],
  },
  {
    slug: "cobranzas", titulo: "Cobranzas", singular: "cobranza", tabla: "cobranzas", permiso: "clientes", ambito: "proyecto",
    columnas: ["fecha", "cliente_id", "cuota_id", "medio", "cuenta_tesoreria_id", "monto", "moneda"],
    descripcion: "Ingresos de clientes. Al registrar una cobranza se suma a la caja o banco elegido.",
    campos: [
      cCliente,
      { nombre: "cuota_id", etiqueta: "Cuota", tipo: "ref", ref: ref("cuotas_cliente", "numero", "estricto") },
      cFecha,
      { nombre: "medio", etiqueta: "Medio", tipo: "opcion", opciones: MEDIOS, requerido: true },
      cCuenta, cMoneda,
      { nombre: "monto", etiqueta: "Monto", tipo: "dinero", requerido: true },
      { nombre: "tipo_cambio", etiqueta: "Tipo de cambio", tipo: "numero" },
      { nombre: "referencia", etiqueta: "Referencia", tipo: "texto" },
    ],
  },
  {
    slug: "centro-de-envios", titulo: "Centro de envíos", singular: "envío", tabla: "envios_cliente", permiso: "clientes",
    ambito: "proyecto", columnas: ["created_at", "cliente_id", "asunto", "estado", "enviado_at"],
    descripcion: "Recordatorios de pago por email a clientes. El envío real requiere configurar un proveedor de correo.",
    campos: [
      cCliente,
      { nombre: "plantilla_id", etiqueta: "Plantilla", tipo: "ref", ref: ref("plantillas_email", "nombre") },
      { nombre: "asunto", etiqueta: "Asunto", tipo: "texto" },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["pendiente", "enviado", "error"] },
    ],
  },

  // ───────────── Inversores ─────────────
  {
    slug: "movimientos-inversores", titulo: "Aportes y retiros", singular: "movimiento", tabla: "movimientos_inversor",
    permiso: "inversores", ambito: "proyecto", columnas: ["fecha", "inversor_id", "tipo", "monto", "moneda", "participacion_pct"],
    campos: [
      { nombre: "inversor_id", etiqueta: "Inversor", tipo: "ref", requerido: true, ref: ref("inversores", "nombre") },
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["aporte", "retiro"], requerido: true },
      cFecha, cMoneda,
      { nombre: "monto", etiqueta: "Monto", tipo: "dinero", requerido: true },
      cCuenta,
      { nombre: "participacion_pct", etiqueta: "Participación %", tipo: "numero" },
      { nombre: "referencia", etiqueta: "Referencia", tipo: "texto" },
    ],
  },

  // ───────────── Tesorería ─────────────
  {
    slug: "movimientos-tesoreria", titulo: "Operaciones de tesorería", singular: "operación", tabla: "movimientos_tesoreria",
    permiso: "tesoreria", ambito: "proyecto", columnas: ["fecha", "cuenta_id", "tipo", "concepto", "rubro_id", "monto", "moneda", "origen"],
    descripcion: "Entradas y salidas de fondos del proyecto. Pagos, cobranzas y aportes generan su movimiento automáticamente.",
    campos: [
      { nombre: "cuenta_id", etiqueta: "Caja / banco", tipo: "ref", requerido: true, ref: ref("cuentas_tesoreria", "nombre") },
      cFecha,
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["ingreso", "egreso"], requerido: true },
      { nombre: "concepto", etiqueta: "Concepto", tipo: "texto", requerido: true },
      cRubro, cMoneda,
      { nombre: "monto", etiqueta: "Monto", tipo: "dinero", requerido: true },
      { nombre: "tipo_cambio", etiqueta: "Tipo de cambio", tipo: "numero" },
      { nombre: "origen", etiqueta: "Origen", tipo: "texto", soloLectura: true },
    ],
  },
  {
    slug: "cheques", titulo: "Cheques", singular: "cheque", tabla: "cheques", permiso: "tesoreria", ambito: "proyecto",
    columnas: ["tipo", "es_echeq", "banco", "numero", "librador", "fecha_pago", "monto", "estado"], orden: { columna: "fecha_pago", asc: true },
    campos: [
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["recibido", "emitido"], requerido: true },
      { nombre: "es_echeq", etiqueta: "Es e-cheq", tipo: "booleano" },
      { nombre: "banco", etiqueta: "Banco", tipo: "texto" },
      { nombre: "numero", etiqueta: "Número", tipo: "texto", requerido: true },
      { nombre: "librador", etiqueta: "Librador / beneficiario", tipo: "texto" },
      { nombre: "fecha_emision", etiqueta: "Emisión", tipo: "fecha" },
      { nombre: "fecha_pago", etiqueta: "Fecha de pago", tipo: "fecha", requerido: true },
      { nombre: "monto", etiqueta: "Monto", tipo: "dinero", requerido: true },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["en_cartera", "depositado", "endosado", "entregado", "debitado", "rechazado"] },
      { nombre: "cuenta_id", etiqueta: "Cuenta", tipo: "ref", ref: ref("cuentas_tesoreria", "nombre") },
    ],
  },
  {
    slug: "cashflow-proyectado", titulo: "Carga de cashflow proyectado", singular: "partida proyectada", tabla: "cashflow_proyectado",
    permiso: "cashflow", ambito: "proyecto", columnas: ["mes", "tipo", "rubro_id", "concepto", "monto", "moneda"], orden: { columna: "mes", asc: true },
    campos: [
      { nombre: "mes", etiqueta: "Mes", tipo: "fecha", requerido: true, ayuda: "Usá el día 1 del mes" },
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["egreso", "ingreso"], requerido: true },
      cRubro,
      { nombre: "concepto", etiqueta: "Concepto", tipo: "texto" },
      cMoneda,
      { nombre: "monto", etiqueta: "Monto", tipo: "dinero", requerido: true },
    ],
  },

  // ───────────── Contabilidad ─────────────
  {
    slug: "asientos", titulo: "Asientos contables", singular: "asiento", tabla: "asientos", permiso: "contabilidad", ambito: "proyecto",
    columnas: ["numero", "fecha", "descripcion", "origen"], orden: { columna: "numero" },
    campos: [
      { nombre: "numero", etiqueta: "N°", tipo: "numero", soloLectura: true },
      cFecha,
      { nombre: "descripcion", etiqueta: "Descripción", tipo: "texto", requerido: true },
    ],
    hijos: [{
      tabla: "asiento_lineas", fk: "asiento_id", titulo: "Líneas (el debe y el haber deben coincidir)",
      campos: [{ nombre: "cuenta_id", etiqueta: "Cuenta", tipo: "ref", requerido: true, ref: ref("cuentas_contables", "nombre", undefined, { imputable: "true" }) }, cCentro, { nombre: "debe", etiqueta: "Debe", tipo: "dinero" }, { nombre: "haber", etiqueta: "Haber", tipo: "dinero" }, { nombre: "detalle", etiqueta: "Detalle", tipo: "texto" }],
    }],
  },

  // ───────────── Vista general ─────────────
  {
    slug: "proyectos", titulo: "Proyectos", singular: "proyecto", tabla: "proyectos", permiso: "proyectos", ambito: "general",
    columnas: ["nombre", "tipo", "ciudad", "moneda", "fecha_inicio", "fecha_fin", "estado"], orden: { columna: "nombre", asc: true },
    campos: [
      { nombre: "nombre", etiqueta: "Nombre del proyecto", tipo: "texto", requerido: true },
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["desarrollo", "construccion", "inmobiliaria"], requerido: true },
      cRazon,
      { nombre: "moneda", etiqueta: "Moneda principal", tipo: "opcion", opciones: MONEDAS, requerido: true },
      { nombre: "tipo_cambio", etiqueta: "Tipo de cambio de referencia", tipo: "numero" },
      { nombre: "pais", etiqueta: "País", tipo: "texto" },
      { nombre: "provincia", etiqueta: "Provincia", tipo: "texto" },
      { nombre: "ciudad", etiqueta: "Ciudad", tipo: "texto" },
      { nombre: "direccion", etiqueta: "Dirección", tipo: "texto" },
      { nombre: "fecha_inicio", etiqueta: "Fecha de inicio", tipo: "fecha" },
      { nombre: "fecha_fin", etiqueta: "Fecha de finalización", tipo: "fecha" },
      { nombre: "tipo_construccion", etiqueta: "Tipo de construcción", tipo: "opcion", opciones: ["edificio en altura", "vivienda", "oficinas", "local comercial", "loteo", "otro"] },
      { nombre: "modalidad_ajuste", etiqueta: "Modalidad de ajuste", tipo: "opcion", opciones: ["CAC", "UVA", "dólar", "precio fijo"] },
      { nombre: "superficie_m2", etiqueta: "Superficie total m²", tipo: "numero" },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["activo", "pausado", "terminado"] },
    ],
  },
  {
    slug: "proveedores", titulo: "Proveedores", singular: "proveedor", tabla: "proveedores", permiso: "proveedores", ambito: "general",
    columnas: ["razon_social", "cuit", "condicion_iva", "rubro", "telefono", "email", "activo"], orden: { columna: "razon_social", asc: true },
    campos: [
      { nombre: "razon_social", etiqueta: "Razón social", tipo: "texto", requerido: true },
      { nombre: "cuit", etiqueta: "CUIT", tipo: "texto" },
      { nombre: "condicion_iva", etiqueta: "Condición IVA", tipo: "opcion", opciones: IVA },
      { nombre: "rubro", etiqueta: "Rubro", tipo: "texto" },
      { nombre: "email", etiqueta: "Email", tipo: "email" },
      { nombre: "telefono", etiqueta: "Teléfono", tipo: "texto" },
      { nombre: "direccion", etiqueta: "Dirección", tipo: "texto" },
      { nombre: "cbu", etiqueta: "CBU / alias", tipo: "texto" },
      { nombre: "contacto", etiqueta: "Contacto", tipo: "texto" },
      { nombre: "activo", etiqueta: "Activo", tipo: "booleano" },
    ],
  },
  {
    slug: "clientes", titulo: "Clientes", singular: "cliente", tabla: "clientes", permiso: "clientes", ambito: "general",
    columnas: ["nombre", "documento", "condicion_iva", "telefono", "email"], orden: { columna: "nombre", asc: true },
    campos: [
      { nombre: "nombre", etiqueta: "Nombre o razón social", tipo: "texto", requerido: true },
      { nombre: "documento", etiqueta: "DNI / CUIT", tipo: "texto" },
      { nombre: "condicion_iva", etiqueta: "Condición IVA", tipo: "opcion", opciones: IVA },
      { nombre: "email", etiqueta: "Email", tipo: "email" },
      { nombre: "telefono", etiqueta: "Teléfono", tipo: "texto" },
      { nombre: "direccion", etiqueta: "Dirección", tipo: "texto" },
    ],
  },
  {
    slug: "inversores", titulo: "Inversores", singular: "inversor", tabla: "inversores", permiso: "inversores", ambito: "general",
    columnas: ["nombre", "documento", "telefono", "email"], orden: { columna: "nombre", asc: true },
    campos: [
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      { nombre: "documento", etiqueta: "DNI / CUIT", tipo: "texto" },
      { nombre: "email", etiqueta: "Email", tipo: "email" },
      { nombre: "telefono", etiqueta: "Teléfono", tipo: "texto" },
    ],
  },
  {
    slug: "cuentas-tesoreria", titulo: "Cajas, bancos y tarjetas", singular: "cuenta", tabla: "cuentas_tesoreria", permiso: "tesoreria",
    ambito: "general", columnas: ["nombre", "tipo", "banco", "numero", "moneda", "razon_social_id", "activa"],
    campos: [
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["caja", "banco", "tarjeta"], requerido: true },
      cRazon,
      { nombre: "banco", etiqueta: "Banco", tipo: "texto" },
      { nombre: "numero", etiqueta: "N° de cuenta", tipo: "texto" },
      { nombre: "cbu", etiqueta: "CBU", tipo: "texto" },
      cMoneda,
      { nombre: "saldo_inicial", etiqueta: "Saldo inicial", tipo: "dinero" },
      { nombre: "activa", etiqueta: "Activa", tipo: "booleano" },
    ],
  },
  {
    slug: "operaciones-inmobiliarias", titulo: "Operaciones inmobiliarias", singular: "operación", tabla: "operaciones_inmobiliarias",
    permiso: "inmobiliaria", ambito: "general", columnas: ["fecha", "oficina", "agente", "tipo", "propiedad", "monto", "comision_monto", "estado"],
    campos: [
      { nombre: "oficina", etiqueta: "Oficina", tipo: "texto" },
      { nombre: "agente", etiqueta: "Agente", tipo: "texto" },
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["venta", "alquiler"], requerido: true },
      { nombre: "propiedad", etiqueta: "Propiedad", tipo: "texto", requerido: true },
      { nombre: "cliente", etiqueta: "Cliente", tipo: "texto" },
      cFecha, cMoneda,
      { nombre: "monto", etiqueta: "Monto de la operación", tipo: "dinero", requerido: true },
      { nombre: "comision_pct", etiqueta: "Comisión %", tipo: "numero" },
      { nombre: "comision_monto", etiqueta: "Comisión", tipo: "dinero" },
      { nombre: "estado", etiqueta: "Estado", tipo: "opcion", opciones: ["en_curso", "cerrada", "caida"] },
    ],
    hijos: [{
      tabla: "liquidaciones", fk: "operacion_id", titulo: "Liquidaciones",
      campos: [{ nombre: "fecha", etiqueta: "Fecha", tipo: "fecha" }, { nombre: "beneficiario", etiqueta: "Beneficiario", tipo: "texto", requerido: true }, { nombre: "forma_pago", etiqueta: "Forma de pago", tipo: "texto" }, { nombre: "moneda", etiqueta: "Moneda", tipo: "opcion", opciones: MONEDAS }, { nombre: "monto", etiqueta: "Monto", tipo: "dinero", requerido: true }],
    }],
  },
  {
    slug: "prospectos-inmobiliaria", titulo: "Prospectos inmobiliaria", singular: "prospecto", tabla: "prospectos",
    permiso: "inmobiliaria", ambito: "general", columnas: ["nombre", "telefono", "origen", "responsable", "prioridad", "etapa"],
    filtroFijo: { modulo: "inmobiliaria" },
    campos: [
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      { nombre: "email", etiqueta: "Email", tipo: "email" },
      { nombre: "telefono", etiqueta: "Teléfono", tipo: "texto" },
      { nombre: "origen", etiqueta: "Origen", tipo: "opcion", opciones: ["web", "redes", "referido", "portal", "otro"] },
      { nombre: "responsable", etiqueta: "Responsable", tipo: "texto" },
      { nombre: "prioridad", etiqueta: "Prioridad", tipo: "opcion", opciones: ["alta", "media", "baja"] },
      { nombre: "etapa", etiqueta: "Etapa", tipo: "opcion", opciones: ["nuevo", "contactado", "visita", "propuesta", "ganado", "perdido"] },
      { nombre: "notas", etiqueta: "Notas", tipo: "textoLargo" },
    ],
  },
  {
    slug: "bienes-de-uso", titulo: "Bienes de uso", singular: "bien de uso", tabla: "bienes_uso", permiso: "bienes_uso", ambito: "general",
    columnas: ["nombre", "categoria", "fecha_alta", "valor_origen", "vida_util_anios", "ubicacion"],
    campos: [
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      { nombre: "categoria", etiqueta: "Categoría", tipo: "opcion", opciones: ["rodados", "maquinaria", "herramientas", "informática", "muebles", "inmuebles"] },
      { nombre: "fecha_alta", etiqueta: "Fecha de alta", tipo: "fecha" },
      { nombre: "valor_origen", etiqueta: "Valor de origen", tipo: "dinero" },
      { nombre: "vida_util_anios", etiqueta: "Vida útil (años)", tipo: "numero" },
      { nombre: "ubicacion", etiqueta: "Ubicación", tipo: "texto" },
    ],
  },
  {
    slug: "razones-sociales", titulo: "Razones sociales", singular: "razón social", tabla: "razones_sociales", permiso: "configuracion",
    ambito: "general", columnas: ["nombre", "cuit", "condicion_iva", "punto_venta"],
    campos: [
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      { nombre: "cuit", etiqueta: "CUIT", tipo: "texto" },
      { nombre: "condicion_iva", etiqueta: "Condición IVA", tipo: "opcion", opciones: IVA },
      { nombre: "domicilio", etiqueta: "Domicilio fiscal", tipo: "texto" },
      { nombre: "punto_venta", etiqueta: "Punto de venta", tipo: "numero" },
    ],
  },
  {
    slug: "rubros-generales", titulo: "Plantilla de rubros", singular: "rubro", tabla: "rubros", permiso: "configuracion", ambito: "general",
    columnas: ["codigo", "nombre", "tipo"], orden: { columna: "codigo", asc: true }, filtroFijo: { proyecto_id: "null" },
    campos: [
      { nombre: "codigo", etiqueta: "Código", tipo: "texto" },
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["egreso", "ingreso"], requerido: true },
    ],
  },
  {
    slug: "indices", titulo: "Índices de ajuste", singular: "valor de índice", tabla: "indices", permiso: "configuracion",
    ambito: "general", columnas: ["nombre", "periodo", "valor"], orden: { columna: "periodo" },
    campos: [
      { nombre: "nombre", etiqueta: "Índice", tipo: "opcion", opciones: ["CAC", "CAC materiales", "CAC mano de obra", "UVA", "ICC", "Dólar MEP"], requerido: true },
      { nombre: "periodo", etiqueta: "Período", tipo: "fecha", requerido: true },
      { nombre: "valor", etiqueta: "Valor", tipo: "numero", requerido: true },
    ],
  },
  {
    slug: "talonarios", titulo: "Talonarios", singular: "talonario", tabla: "talonarios", permiso: "configuracion", ambito: "general",
    columnas: ["razon_social_id", "tipo_comprobante", "punto_venta", "proximo_numero"],
    campos: [cRazon, { nombre: "tipo_comprobante", etiqueta: "Comprobante", tipo: "texto", requerido: true }, { nombre: "punto_venta", etiqueta: "Punto de venta", tipo: "numero" }, { nombre: "proximo_numero", etiqueta: "Próximo número", tipo: "numero" }],
  },
  {
    slug: "plantillas-email", titulo: "Plantillas de email", singular: "plantilla", tabla: "plantillas_email", permiso: "configuracion",
    ambito: "general", columnas: ["nombre", "asunto"],
    campos: [{ nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true }, { nombre: "asunto", etiqueta: "Asunto", tipo: "texto" }, { nombre: "cuerpo", etiqueta: "Cuerpo", tipo: "textoLargo", ayuda: "Podés usar {cliente}, {monto}, {vencimiento}" }],
  },
  {
    slug: "plan-de-cuentas", titulo: "Plan de cuentas", singular: "cuenta contable", tabla: "cuentas_contables", permiso: "contabilidad",
    ambito: "general", columnas: ["codigo", "nombre", "tipo", "imputable"], orden: { columna: "codigo", asc: true },
    campos: [
      { nombre: "codigo", etiqueta: "Código", tipo: "texto", requerido: true },
      { nombre: "nombre", etiqueta: "Nombre", tipo: "texto", requerido: true },
      { nombre: "tipo", etiqueta: "Tipo", tipo: "opcion", opciones: ["activo", "pasivo", "patrimonio", "ingreso", "egreso"], requerido: true },
      { nombre: "imputable", etiqueta: "Imputable", tipo: "booleano" },
    ],
  },
];

export function buscarModulo(ambito: Modulo["ambito"], slug: string) {
  return MODULOS.find((m) => m.ambito === ambito && m.slug === slug);
}

// Permisos que aparecen en el editor de roles
export const PERMISOS: { clave: string; titulo: string; descripcion: string }[] = [
  { clave: "dashboard", titulo: "Tableros", descripcion: "Dashboards del proyecto y de la vista general." },
  { clave: "cashflow", titulo: "Cashflow", descripcion: "Cashflow proyectado, real y comparativo." },
  { clave: "proyectos", titulo: "Proyectos", descripcion: "Información del proyecto, centros de costo, rubros e ítems." },
  { clave: "aprobaciones", titulo: "Aprobaciones", descripcion: "Configurar circuitos y aprobar documentos." },
  { clave: "compras", titulo: "Compras", descripcion: "Pedidos, órdenes de compra, listas de precios, contratos y certificados." },
  { clave: "proveedores", titulo: "Proveedores", descripcion: "Listado, facturas y documentos, cuentas corrientes." },
  { clave: "pagos", titulo: "Pagos", descripcion: "Órdenes de pago, comprobantes de pago y retenciones." },
  { clave: "obra", titulo: "Gestión de obra", descripcion: "Tabla presupuestal, base 0 y cronograma." },
  { clave: "stock", titulo: "Stock", descripcion: "Almacenes, movimientos y existencias." },
  { clave: "tareas", titulo: "Tareas y calendario", descripcion: "Tareas y eventos por proyecto." },
  { clave: "comercial", titulo: "Comercial", descripcion: "Unidades, lista de precios y prospectos." },
  { clave: "clientes", titulo: "Clientes", descripcion: "Ventas, cuotas, facturas, cobranzas, envíos y cuentas corrientes." },
  { clave: "inversores", titulo: "Inversores", descripcion: "Aportes, retiros y cuentas corrientes." },
  { clave: "tesoreria", titulo: "Tesorería", descripcion: "Cajas, bancos, tarjetas, operaciones y cheques." },
  { clave: "contabilidad", titulo: "Contabilidad", descripcion: "Plan de cuentas, asientos y reportes contables." },
  { clave: "inmobiliaria", titulo: "Inmobiliaria", descripcion: "Operaciones, liquidaciones y prospectos inmobiliarios." },
  { clave: "bienes_uso", titulo: "Bienes de uso", descripcion: "Registro de bienes de uso." },
  { clave: "configuracion", titulo: "Configuración", descripcion: "Razones sociales, índices, talonarios y plantillas." },
  { clave: "usuarios", titulo: "Usuarios y roles", descripcion: "Alta de usuarios, roles y acceso a proyectos." },
];
