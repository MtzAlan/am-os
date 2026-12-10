/* AM OS — datos de muestra. Todas las fechas son relativas a hoy para que el prototipo siempre se vea "vivo".
   Nada aquí es real: nombres, cifras y documentos son de ejemplo. */
window.AIDEN_SEED_VERSION = 5;
window.AIDEN_SEED_DEMO = function () {
  const pad = (n) => String(n).padStart(2, '0');
  const D = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const YM = (back) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - back); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };

  const equipo = [
    { id: 'e1', nombre: 'Alan Martínez', puesto: 'Director y líder técnico', especialidad: 'Arquitectura y ventas', habilidades: ['Estrategia', 'Full‑stack', 'Ventas consultivas'], capacidad: 40, costoHora: 450, sueldoMes: 45000, rendimiento: 0.94 },
    { id: 'e2', nombre: 'Mariana Ortega', puesto: 'Diseñadora UX/UI', especialidad: 'Diseño de producto', habilidades: ['Figma', 'Sistemas de diseño', 'Investigación'], capacidad: 40, costoHora: 280, sueldoMes: 26000, rendimiento: 0.91 },
    { id: 'e3', nombre: 'Diego Ruelas', puesto: 'Desarrollador front‑end', especialidad: 'Web y PWA', habilidades: ['React', 'TypeScript', 'Accesibilidad'], capacidad: 40, costoHora: 300, sueldoMes: 30000, rendimiento: 0.88 },
    { id: 'e4', nombre: 'Sofía Lomelí', puesto: 'Desarrolladora back‑end', especialidad: 'APIs y bases de datos', habilidades: ['Node.js', 'PostgreSQL', 'Integraciones'], capacidad: 40, costoHora: 340, sueldoMes: 34000, rendimiento: 0.96 },
    { id: 'e5', nombre: 'Iván Castañeda', puesto: 'Soporte y automatización', especialidad: 'Automatizaciones', habilidades: ['n8n', 'WhatsApp API', 'Soporte'], capacidad: 30, costoHora: 220, sueldoMes: 20000, rendimiento: 0.85 },
  ];

  const clientes = [
    { id: 'c1', nombre: 'Clínica Dental Sonríe', razon: 'Servicios Dentales Sonríe, S.C.', contacto: 'Dra. Paola Rentería', correo: 'paola@dentalsonrie.example', telefono: '33 5550 0141', industria: 'Salud', direccion: 'Av. Guadalupe 4120, Zapopan, Jal.', web: '', registro: D(-64), ejecutivoId: 'e1', estado: 'Cliente activo', notas: 'Quiere reducir las citas perdidas. Decide rápido si ve avances cada semana.' },
    { id: 'c2', nombre: 'Mariscos El Faro', razon: 'Operadora El Faro de Occidente, S.A. de C.V.', contacto: 'Luis Arámbula', correo: 'luis@elfaro.example', telefono: '33 5550 0178', industria: 'Restaurantes', direccion: 'Calle Independencia 88, Tlaquepaque, Jal.', web: 'https://elfaro.example', registro: D(-210), ejecutivoId: 'e1', estado: 'Cliente recurrente', notas: 'Segunda sucursal en puerta. Buen candidato para pedidos en línea.' },
    { id: 'c3', nombre: 'Servicio Automotriz Ruta 80', razon: 'Ruta 80 Servicio Automotriz, S.A. de C.V.', contacto: 'Ing. Héctor Villaseñor', correo: 'hector@ruta80.example', telefono: '33 5550 0122', industria: 'Automotriz', direccion: 'Periférico Sur 7800, Tlaquepaque, Jal.', web: '', registro: D(-80), ejecutivoId: 'e1', estado: 'Cliente activo', notas: 'Tres sucursales. Necesita historial por vehículo y avisos de servicio.' },
    { id: 'c4', nombre: 'Constructora Altavista', razon: 'Grupo Constructor Altavista, S.A.P.I. de C.V.', contacto: 'Arq. Daniela Fonseca', correo: 'dfonseca@altavista.example', telefono: '33 5550 0190', industria: 'Construcción', direccion: 'Av. Américas 1500, piso 9, Guadalajara, Jal.', web: 'https://altavista.example', registro: D(-190), ejecutivoId: 'e1', estado: 'Cliente activo', notas: 'Cuenta más grande. Compras pide orden de compra antes de cada factura.' },
    { id: 'c5', nombre: 'Estudio Pilates Alma', razon: 'Alma Bienestar, S. de R.L. de C.V.', contacto: 'Regina Covarrubias', correo: 'regina@almapilates.example', telefono: '33 5550 0117', industria: 'Bienestar', direccion: 'Av. Providencia 2330, Guadalajara, Jal.', web: '', registro: D(-21), ejecutivoId: 'e2', estado: 'En negociación', notas: 'Compara contra una app de reservas genérica. Le importa mucho el diseño.' },
    { id: 'c6', nombre: 'Distribuidora La Central', razon: 'Abarrotes La Central de Occidente, S.A. de C.V.', contacto: 'Martín Preciado', correo: 'mpreciado@lacentral.example', telefono: '33 5550 0155', industria: 'Mayoreo', direccion: 'Mercado de Abastos, bodega 214, Guadalajara, Jal.', web: '', registro: D(-55), ejecutivoId: 'e5', estado: 'Cliente activo', notas: 'Reciben más de 200 pedidos diarios por WhatsApp.' },
    { id: 'c7', nombre: 'Ibarra & Asociados', razon: 'Ibarra y Asociados Contadores, S.C.', contacto: 'C.P. Ernesto Ibarra', correo: 'eibarra@ibarraasociados.example', telefono: '33 5550 0133', industria: 'Servicios profesionales', direccion: 'Av. Chapultepec 480, Guadalajara, Jal.', web: 'https://ibarraasociados.example', registro: D(-12), ejecutivoId: 'e1', estado: 'Contactado', notas: 'Busca un portal para que sus clientes suban documentos.' },
    { id: 'c8', nombre: 'Tostadores del Valle', razon: 'Café Tostadores del Valle, S.A. de C.V.', contacto: 'Ana Sofía Meza', correo: 'ana@tostadoresdelvalle.example', telefono: '33 5550 0109', industria: 'Alimentos y bebidas', direccion: 'Calle Morelos 310, Tequila, Jal.', web: '', registro: D(-4), ejecutivoId: 'e2', estado: 'Prospecto', notas: 'Llegó por recomendación de Mariscos El Faro.' },
    { id: 'c9', nombre: 'Inmobiliaria Punto Sur', razon: 'Punto Sur Bienes Raíces, S.A. de C.V.', contacto: 'Lic. Fernanda Aceves', correo: 'faceves@puntosur.example', telefono: '33 5550 0166', industria: 'Bienes raíces', direccion: 'Av. López Mateos Sur 5060, Zapopan, Jal.', web: 'https://puntosur.example', registro: D(-38), ejecutivoId: 'e1', estado: 'Cliente activo', notas: '18 asesores. Hoy llevan sus prospectos en hojas de cálculo.' },
    { id: 'c10', nombre: 'Ferretería El Tornillo', razon: 'Ferretera El Tornillo, S.A. de C.V.', contacto: 'Rubén Navarro', correo: 'ruben@eltornillo.example', telefono: '33 5550 0102', industria: 'Comercio', direccion: 'Av. Revolución 1900, Guadalajara, Jal.', web: '', registro: D(-170), ejecutivoId: 'e5', estado: 'Inactivo', notas: 'Pausó la tienda en línea por inventario. Retomar en febrero.' },
    { id: 'c11', nombre: 'Hotel Casa Jacaranda', razon: 'Hospedajes Jacaranda, S.A. de C.V.', contacto: 'Gabriel Ochoa', correo: 'gochoa@casajacaranda.example', telefono: '33 5550 0188', industria: 'Hospitalidad', direccion: 'Calle Juárez 55, Ajijic, Jal.', web: 'https://casajacaranda.example', registro: D(-95), ejecutivoId: 'e2', estado: 'Perdido', notas: 'Eligió un motor de reservas de franquicia.' },
  ];

  const alcance = (o) => Object.assign({ vendido: '', incluye: [], noIncluye: [], modulos: 0, unidad: 'módulos', funcionalidades: [], revisiones: { incluidas: 2, usadas: 0 }, hitos: [] }, o);
  const proyectos = [
    { id: 'p1', codigo: 'AM-2601', nombre: 'Sitio web y agenda en línea', clienteId: 'c1', servicio: 'Página web', responsableId: 'e2', equipo: ['e2', 'e3', 'e4'], inicio: D(-32), entrega: D(12), presupuesto: 48000, presupuestoCosto: 27000, avance: 0.65, prioridad: 'Media', estado: 'En desarrollo',
      alcance: alcance({ vendido: 'Sitio web de 6 secciones con agenda en línea y recordatorios por WhatsApp.', incluye: ['Diseño a medida', '6 secciones', 'Agenda en línea', 'Recordatorios por WhatsApp', 'Dominio y hosting del primer año'], noIncluye: ['Expediente clínico', 'Cobro en línea', 'Redacción de artículos del blog'], modulos: 6, unidad: 'secciones', funcionalidades: ['Agenda por doctor', 'Confirmación automática', 'Formulario de primera visita'], revisiones: { incluidas: 2, usadas: 1 }, hitos: [{ t: 'Diseño aprobado', fecha: D(-18), hecho: true }, { t: 'Agenda funcionando', fecha: D(2), hecho: false }, { t: 'Publicación', fecha: D(12), hecho: false }] }),
      entregables: [{ t: 'Mapa del sitio y wireframes', fecha: D(-25), estado: 'Entregado' }, { t: 'Diseño visual', fecha: D(-18), estado: 'Aprobado' }, { t: 'Sitio en pruebas', fecha: D(4), estado: 'En curso' }, { t: 'Capacitación de recepción', fecha: D(11), estado: 'Pendiente' }],
      riesgos: [{ t: 'Faltan fotos del consultorio para la galería', nivel: 'Media' }], dependencias: ['Acceso al número de WhatsApp Business de la clínica'],
      historial: [{ fecha: D(-32), t: 'Proyecto creado a partir de la oportunidad ganada' }, { fecha: D(-18), t: 'El cliente aprobó el diseño visual' }, { fecha: D(-6), t: 'Se agregó un formulario de primera visita (cambio aprobado)' }] },
    { id: 'p2', codigo: 'AM-2602', nombre: 'CRM de órdenes de servicio', clienteId: 'c3', servicio: 'CRM', responsableId: 'e4', equipo: ['e1', 'e3', 'e4'], inicio: D(-45), entrega: D(40), presupuesto: 165000, presupuestoCosto: 96000, avance: 0.42, prioridad: 'Alta', estado: 'En desarrollo',
      alcance: alcance({ vendido: 'CRM para tres sucursales con órdenes de servicio, historial por vehículo y avisos al cliente.', incluye: ['Órdenes de servicio', 'Historial por vehículo', 'Avisos por WhatsApp', 'Tablero por sucursal', '2 capacitaciones'], noIncluye: ['Facturación electrónica', 'Inventario de refacciones', 'App nativa'], modulos: 5, funcionalidades: ['Recepción con fotos', 'Cotización al cliente', 'Recordatorio de próximo servicio', 'Roles por sucursal'], revisiones: { incluidas: 3, usadas: 1 }, hitos: [{ t: 'Modelo de datos', fecha: D(-30), hecho: true }, { t: 'Órdenes de servicio', fecha: D(-5), hecho: true }, { t: 'Avisos por WhatsApp', fecha: D(14), hecho: false }, { t: 'Puesta en marcha', fecha: D(40), hecho: false }] }),
      entregables: [{ t: 'Prototipo navegable', fecha: D(-28), estado: 'Aprobado' }, { t: 'Módulo de órdenes', fecha: D(-5), estado: 'Entregado' }, { t: 'Módulo de avisos', fecha: D(14), estado: 'En curso' }, { t: 'Migración de clientes', fecha: D(30), estado: 'Pendiente' }],
      riesgos: [{ t: 'La base de clientes actual está en tres archivos distintos', nivel: 'Alta' }, { t: 'Aprobación de plantillas de WhatsApp', nivel: 'Media' }], dependencias: ['Plantillas de WhatsApp aprobadas', 'Lista de clientes de las tres sucursales'],
      historial: [{ fecha: D(-45), t: 'Arranque del proyecto' }, { fecha: D(-5), t: 'Módulo de órdenes entregado a pruebas' }] },
    { id: 'p3', codigo: 'AM-2603', nombre: 'App de seguimiento de obra', clienteId: 'c4', servicio: 'App / software', responsableId: 'e1', equipo: ['e1', 'e2', 'e3', 'e4'], inicio: D(-110), entrega: D(-4), presupuesto: 320000, presupuestoCosto: 190000, avance: 0.86, prioridad: 'Alta', estado: 'En revisión',
      alcance: alcance({ vendido: 'Aplicación web para residentes de obra: bitácora diaria, avance por partida y reporte semanal.', incluye: ['Bitácora con fotos', 'Avance por partida', 'Reporte semanal en PDF', 'Hasta 40 usuarios', 'Modo sin conexión para captura'], noIncluye: ['Estimaciones y cobranza', 'Integración con el ERP', 'App en tiendas (App Store / Google Play)'], modulos: 4, funcionalidades: ['Captura sin conexión', 'Firma del residente', 'Alertas de atraso por partida'], revisiones: { incluidas: 3, usadas: 4 }, hitos: [{ t: 'Bitácora', fecha: D(-70), hecho: true }, { t: 'Avance por partida', fecha: D(-35), hecho: true }, { t: 'Reporte semanal', fecha: D(-12), hecho: true }, { t: 'Entrega final', fecha: D(-4), hecho: false }] }),
      entregables: [{ t: 'Bitácora diaria', fecha: D(-70), estado: 'Aprobado' }, { t: 'Avance por partida', fecha: D(-35), estado: 'Aprobado' }, { t: 'Reporte semanal', fecha: D(-12), estado: 'Entregado' }, { t: 'Manual de usuario', fecha: D(-4), estado: 'En curso' }],
      riesgos: [{ t: 'Se rebasó el número de revisiones incluidas', nivel: 'Alta' }, { t: 'El cliente pide integración con su ERP, fuera de alcance', nivel: 'Alta' }], dependencias: ['Visto bueno de la dirección de obra'],
      historial: [{ fecha: D(-110), t: 'Arranque del proyecto' }, { fecha: D(-22), t: 'Cuarta ronda de revisiones solicitada' }, { fecha: D(-4), t: 'Fecha de entrega vencida' }] },
    { id: 'p4', codigo: 'AM-2604', nombre: 'Automatización de pedidos por WhatsApp', clienteId: 'c6', servicio: 'Automatización', responsableId: 'e5', equipo: ['e4', 'e5'], inicio: D(-28), entrega: D(9), presupuesto: 72000, presupuestoCosto: 38000, avance: 0.5, prioridad: 'Media', estado: 'Esperando al cliente',
      alcance: alcance({ vendido: 'Flujo que recibe pedidos por WhatsApp, los valida contra el catálogo y los envía a almacén.', incluye: ['Catálogo de hasta 800 productos', 'Confirmación al cliente', 'Hoja de surtido para almacén', 'Reporte diario'], noIncluye: ['Cobro en línea', 'Rutas de reparto'], modulos: 3, unidad: 'flujos', funcionalidades: ['Lectura de pedidos en texto libre', 'Validación de existencias'], revisiones: { incluidas: 2, usadas: 0 }, hitos: [{ t: 'Catálogo cargado', fecha: D(-8), hecho: false }, { t: 'Piloto con 10 clientes', fecha: D(3), hecho: false }] }),
      entregables: [{ t: 'Flujo de pedidos', fecha: D(-10), estado: 'Entregado' }, { t: 'Carga de catálogo', fecha: D(-8), estado: 'Bloqueado' }, { t: 'Piloto', fecha: D(3), estado: 'Pendiente' }],
      riesgos: [{ t: 'El cliente no ha enviado el catálogo con precios', nivel: 'Alta' }], dependencias: ['Catálogo con precios vigentes'],
      historial: [{ fecha: D(-28), t: 'Arranque del proyecto' }, { fecha: D(-8), t: 'En espera del catálogo del cliente' }] },
    { id: 'p5', codigo: 'AM-2605', nombre: 'CRM inmobiliario', clienteId: 'c9', servicio: 'CRM', responsableId: 'e1', equipo: ['e1', 'e2', 'e4'], inicio: D(-6), entrega: D(85), presupuesto: 210000, presupuestoCosto: 122000, avance: 0.08, prioridad: 'Alta', estado: 'Planeación',
      alcance: alcance({ vendido: 'CRM para 18 asesores con captación de prospectos, seguimiento y tablero de dirección.', incluye: ['Captura desde portales y redes', 'Asignación automática', 'Seguimiento por etapas', 'Tablero de dirección', 'App instalable (PWA)'], noIncluye: ['Sitio web público', 'Firma electrónica de contratos'], modulos: 6, funcionalidades: ['Reparto de prospectos por turno', 'Recordatorios de seguimiento', 'Reporte de comisiones'], revisiones: { incluidas: 3, usadas: 0 }, hitos: [{ t: 'Levantamiento', fecha: D(6), hecho: false }, { t: 'Prototipo', fecha: D(24), hecho: false }, { t: 'Primera versión', fecha: D(60), hecho: false }] }),
      entregables: [{ t: 'Documento de alcance', fecha: D(6), estado: 'En curso' }, { t: 'Prototipo navegable', fecha: D(24), estado: 'Pendiente' }],
      riesgos: [{ t: 'Los portales cambian su formato de prospectos sin aviso', nivel: 'Media' }], dependencias: ['Accesos a los portales inmobiliarios'],
      historial: [{ fecha: D(-6), t: 'Contrato firmado y proyecto creado' }] },
    { id: 'p6', codigo: 'AM-2598', nombre: 'Menú digital y sitio web', clienteId: 'c2', servicio: 'Página web', responsableId: 'e2', equipo: ['e2', 'e3'], inicio: D(-120), entrega: D(-62), presupuesto: 28000, presupuestoCosto: 14500, avance: 1, prioridad: 'Baja', estado: 'Finalizado',
      alcance: alcance({ vendido: 'Sitio de una página con menú digital y código QR para mesas.', incluye: ['Menú con fotos', 'Código QR', 'Mapa y horarios'], noIncluye: ['Pedidos en línea'], modulos: 1, unidad: 'páginas', revisiones: { incluidas: 2, usadas: 2 }, hitos: [{ t: 'Publicación', fecha: D(-62), hecho: true }] }),
      entregables: [{ t: 'Sitio publicado', fecha: D(-62), estado: 'Aprobado' }], riesgos: [], dependencias: [], historial: [{ fecha: D(-62), t: 'Proyecto entregado y cerrado' }] },
    { id: 'p7', codigo: 'AM-2606', nombre: 'Póliza de mantenimiento anual', clienteId: 'c2', servicio: 'Mantenimiento y soporte', responsableId: 'e5', equipo: ['e5'], inicio: D(-60), entrega: D(305), presupuesto: 30000, presupuestoCosto: 13000, avance: 0.17, prioridad: 'Baja', estado: 'En desarrollo',
      alcance: alcance({ vendido: 'Soporte mensual: actualizaciones del menú, respaldos y hasta 4 horas de cambios al mes.', incluye: ['Respaldos semanales', '4 horas de cambios al mes', 'Monitoreo'], noIncluye: ['Secciones nuevas', 'Rediseño'], modulos: 12, unidad: 'meses', revisiones: { incluidas: 0, usadas: 0 }, hitos: [] }),
      entregables: [{ t: 'Reporte mensual', fecha: D(20), estado: 'Pendiente' }], riesgos: [], dependencias: [], historial: [{ fecha: D(-60), t: 'Inicio de la póliza' }] },
    { id: 'p8', codigo: 'AM-2607', nombre: 'Portal de proveedores', clienteId: 'c4', servicio: 'Solución a medida', responsableId: 'e4', equipo: ['e3', 'e4'], inicio: D(10), entrega: D(95), presupuesto: 140000, presupuestoCosto: 82000, avance: 0, prioridad: 'Media', estado: 'Por iniciar',
      alcance: alcance({ vendido: 'Portal para que los proveedores suban facturas y consulten el estado de sus pagos.', incluye: ['Alta de proveedores', 'Carga de facturas', 'Estado de pagos', 'Avisos por correo'], noIncluye: ['Validación fiscal automática', 'Integración con bancos'], modulos: 4, revisiones: { incluidas: 2, usadas: 0 }, hitos: [{ t: 'Arranque', fecha: D(10), hecho: false }] }),
      entregables: [{ t: 'Documento de alcance', fecha: D(17), estado: 'Pendiente' }], riesgos: [{ t: 'Depende de que termine la app de obra', nivel: 'Media' }], dependencias: ['Cierre de AM-2603'], historial: [{ fecha: D(-9), t: 'Anticipo en preparación' }] },
    { id: 'p9', codigo: 'AM-2599', nombre: 'Tienda en línea', clienteId: 'c10', servicio: 'Página web', responsableId: 'e3', equipo: ['e3'], inicio: D(-150), entrega: D(60), presupuesto: 55000, presupuestoCosto: 30000, avance: 0.3, prioridad: 'Baja', estado: 'En pausa',
      alcance: alcance({ vendido: 'Tienda en línea con 300 productos y pago con tarjeta.', incluye: ['Catálogo de 300 productos', 'Pago con tarjeta', 'Envíos locales'], noIncluye: ['Sincronización con punto de venta'], modulos: 300, unidad: 'productos', revisiones: { incluidas: 2, usadas: 0 }, hitos: [] }),
      entregables: [{ t: 'Diseño de tienda', fecha: D(-120), estado: 'Aprobado' }], riesgos: [{ t: 'Inventario del cliente sin depurar', nivel: 'Media' }], dependencias: ['Inventario depurado'], historial: [{ fecha: D(-100), t: 'El cliente pidió pausar el proyecto' }] },
  ];

  const T = (id, proyectoId, nombre, responsableId, estado, prioridad, inicio, limite, est, real, extra) => Object.assign({ id, proyectoId, nombre, descripcion: '', responsableId, estado, prioridad, inicio: D(inicio), limite: D(limite), est, real, dependeDe: [], subtareas: [], comentarios: [], archivos: [], recurrente: '', recordatorio: '' }, extra || {});
  const tareas = [
    T('t1', 'p1', 'Maquetar las 6 secciones', 'e3', 'En curso', 'Alta', -14, 1, 32, 26, { subtareas: [{ t: 'Inicio', hecha: true }, { t: 'Servicios', hecha: true }, { t: 'Doctores', hecha: true }, { t: 'Galería', hecha: false }, { t: 'Contacto', hecha: false }, { t: 'Agenda', hecha: false }], comentarios: [{ autorId: 'e2', fecha: D(-2), texto: 'La galería espera las fotos del consultorio.' }] }),
    T('t2', 'p1', 'Conectar agenda con WhatsApp', 'e4', 'En curso', 'Alta', -6, 2, 18, 9, { dependeDe: ['t1'], recordatorio: D(1) }),
    T('t3', 'p1', 'Diseño visual y guía de estilo', 'e2', 'Hecha', 'Media', -30, -18, 24, 27),
    T('t4', 'p1', 'Capacitar a recepción', 'e2', 'Pendiente', 'Baja', 9, 11, 3, 0),
    T('t5', 'p2', 'Modelo de datos y roles por sucursal', 'e4', 'Hecha', 'Alta', -44, -30, 40, 44),
    T('t6', 'p2', 'Módulo de órdenes de servicio', 'e3', 'Hecha', 'Alta', -30, -5, 70, 78),
    T('t7', 'p2', 'Avisos y plantillas de WhatsApp', 'e4', 'En curso', 'Alta', -5, 14, 36, 12, { subtareas: [{ t: 'Plantilla de recepción', hecha: true }, { t: 'Plantilla de cotización', hecha: false }, { t: 'Recordatorio de servicio', hecha: false }] }),
    T('t8', 'p2', 'Migrar clientes de las tres sucursales', 'e1', 'Bloqueada', 'Media', 10, 30, 24, 2, { descripcion: 'Falta el archivo de la sucursal Tonalá.', comentarios: [{ autorId: 'e1', fecha: D(-1), texto: 'Héctor queda de enviarlo el viernes.' }] }),
    T('t9', 'p2', 'Tablero por sucursal', 'e3', 'Pendiente', 'Media', 12, 28, 30, 0, { dependeDe: ['t7'] }),
    T('t10', 'p3', 'Bitácora diaria con fotos', 'e3', 'Hecha', 'Alta', -108, -70, 110, 128),
    T('t11', 'p3', 'Avance por partida', 'e4', 'Hecha', 'Alta', -72, -35, 120, 138),
    T('t12', 'p3', 'Captura sin conexión', 'e1', 'Hecha', 'Alta', -60, -30, 60, 84),
    T('t13', 'p3', 'Reporte semanal en PDF', 'e4', 'Hecha', 'Media', -34, -12, 40, 52),
    T('t14', 'p3', 'Ajustes de la cuarta revisión', 'e3', 'En curso', 'Alta', -20, -6, 24, 46, { descripcion: 'Revisión fuera de las tres incluidas.', comentarios: [{ autorId: 'e1', fecha: D(-3), texto: 'Cotizar como cambio antes de seguir.' }] }),
    T('t15', 'p3', 'Diseño de interfaz', 'e2', 'Hecha', 'Media', -110, -85, 70, 86),
    T('t16', 'p3', 'Manual de usuario', 'e2', 'En curso', 'Media', -8, -4, 12, 6),
    T('t17', 'p4', 'Flujo de lectura de pedidos', 'e5', 'Hecha', 'Alta', -27, -10, 40, 43),
    T('t18', 'p4', 'Cargar catálogo con precios', 'e5', 'Bloqueada', 'Alta', -10, -8, 10, 1, { descripcion: 'El cliente no ha enviado el catálogo.' }),
    T('t19', 'p4', 'Validación de existencias', 'e4', 'Pendiente', 'Media', -2, 5, 22, 4, { dependeDe: ['t18'] }),
    T('t20', 'p4', 'Piloto con 10 clientes', 'e5', 'Pendiente', 'Media', 3, 9, 12, 0, { dependeDe: ['t19'] }),
    T('t21', 'p5', 'Levantamiento con dirección y asesores', 'e1', 'En curso', 'Alta', -5, 6, 20, 8, { subtareas: [{ t: 'Entrevista con dirección', hecha: true }, { t: 'Sesión con 4 asesores', hecha: false }, { t: 'Mapa del proceso actual', hecha: false }] }),
    T('t22', 'p5', 'Arquitectura de información', 'e2', 'Pendiente', 'Media', 6, 16, 24, 0, { dependeDe: ['t21'] }),
    T('t23', 'p5', 'Conectores con portales inmobiliarios', 'e4', 'Pendiente', 'Alta', 14, 40, 60, 0),
    T('t24', 'p7', 'Respaldo y actualización semanal', 'e5', 'Pendiente', 'Baja', -1, 4, 2, 8, { recurrente: 'Semanal', recordatorio: D(4) }),
    T('t25', 'p7', 'Actualizar precios del menú de temporada', 'e5', 'En curso', 'Baja', -2, 0, 2, 1),
    T('t26', 'p6', 'Diseño y publicación del menú digital', 'e2', 'Hecha', 'Media', -118, -62, 30, 28),
    T('t27', 'p6', 'Maquetación del sitio', 'e3', 'Hecha', 'Media', -100, -65, 20, 19),
    T('t28', 'p9', 'Diseño de la tienda', 'e3', 'Hecha', 'Baja', -148, -120, 30, 33),
    T('t29', '', 'Preparar propuesta para Estudio Pilates Alma', 'e1', 'En curso', 'Alta', -2, 1, 4, 2, { descripcion: 'Incluir comparación contra la app de reservas genérica.' }),
    T('t30', '', 'Renovar dominios que vencen este mes', 'e5', 'Pendiente', 'Media', 0, 6, 1, 0, { recurrente: 'Mensual', recordatorio: D(5) }),
    T('t31', '', 'Cierre contable del mes', 'e1', 'Pendiente', 'Media', 15, 22, 3, 0, { recurrente: 'Mensual' }),
  ];

  const asignaciones = [
    { personaId: 'e1', proyectoId: 'p2', horasSemana: 6 }, { personaId: 'e1', proyectoId: 'p3', horasSemana: 10 }, { personaId: 'e1', proyectoId: 'p5', horasSemana: 14 },
    { personaId: 'e2', proyectoId: 'p1', horasSemana: 10 }, { personaId: 'e2', proyectoId: 'p3', horasSemana: 8 }, { personaId: 'e2', proyectoId: 'p5', horasSemana: 8 },
    { personaId: 'e3', proyectoId: 'p1', horasSemana: 16 }, { personaId: 'e3', proyectoId: 'p2', horasSemana: 14 }, { personaId: 'e3', proyectoId: 'p3', horasSemana: 14 },
    { personaId: 'e4', proyectoId: 'p1', horasSemana: 8 }, { personaId: 'e4', proyectoId: 'p2', horasSemana: 18 }, { personaId: 'e4', proyectoId: 'p4', horasSemana: 6 }, { personaId: 'e4', proyectoId: 'p5', horasSemana: 6 },
    { personaId: 'e5', proyectoId: 'p4', horasSemana: 10 }, { personaId: 'e5', proyectoId: 'p7', horasSemana: 4 },
  ];

  const O = (id, titulo, clienteId, servicio, valor, prob, etapa, cierre, responsableId, proxTxt, proxDia, notas, creada) => ({ id, titulo, clienteId, servicio, valor, prob, etapa, cierre: D(cierre), responsableId, proxima: { texto: proxTxt, fecha: proxTxt ? D(proxDia) : '' }, notas, docs: [], creada: D(creada) });
  const oportunidades = [
    O('o1', 'App de reservas y membresías', 'c5', 'App / software', 185000, 0.6, 'Negociación', 6, 'e1', 'Enviar propuesta ajustada', 1, 'Piden dividir el pago en cuatro partes.', -21),
    O('o2', 'Portal de clientes para el despacho', 'c7', 'Solución a medida', 120000, 0.35, 'Análisis de necesidades', 30, 'e1', 'Sesión de levantamiento', 3, 'Quieren carga de documentos y avisos de vencimientos.', -12),
    O('o3', 'Tienda en línea de café', 'c8', 'Página web', 42000, 0.2, 'Primer contacto', 35, 'e2', 'Llamada de descubrimiento', 2, 'Vende hoy solo por Instagram.', -4),
    O('o4', 'Pedidos en línea, segunda sucursal', 'c2', 'Página web', 38000, 0.8, 'Propuesta enviada', 8, 'e1', 'Dar seguimiento a la propuesta', 0, 'Luis ya la revisó con su socio.', -15),
    O('o5', 'Integración con ERP de obra', 'c4', 'Solución a medida', 260000, 0.5, 'Reunión', 45, 'e1', 'Reunión con sistemas', 5, 'Nace de las solicitudes fuera de alcance del proyecto de obra.', -9),
    O('o6', 'Recordatorios de servicio automáticos', 'c3', 'Automatización', 48000, 0.7, 'Propuesta enviada', 12, 'e5', 'Resolver dudas de costos por mensaje', 2, 'Complemento natural del CRM.', -18),
    O('o7', 'Póliza de soporte anual', 'c1', 'Mantenimiento y soporte', 21600, 0.75, 'Negociación', 14, 'e5', 'Enviar contrato', 4, 'Se activa al publicar el sitio.', -7),
    O('o8', 'Sitio web corporativo', 'c9', 'Página web', 68000, 0.3, 'Nuevo prospecto', 60, 'e2', '', 0, 'Mencionado durante el levantamiento del CRM.', -3),
    O('o9', 'CRM inmobiliario', 'c9', 'CRM', 210000, 1, 'Ganado', -6, 'e1', '', 0, 'Convertido en el proyecto AM-2605.', -38),
    O('o10', 'Motor de reservas del hotel', 'c11', 'App / software', 150000, 0, 'Perdido', -30, 'e2', '', 0, 'Eligieron el motor de la franquicia. Motivo: precio y tiempo.', -95),
  ];

  const cotizaciones = [
    { id: 'q1', folio: 'COT-0142', clienteId: 'c5', oportunidadId: 'o1', concepto: 'App de reservas y membresías', monto: 185000, fecha: D(-9), estado: 'Pendiente' },
    { id: 'q2', folio: 'COT-0143', clienteId: 'c2', oportunidadId: 'o4', concepto: 'Pedidos en línea, segunda sucursal', monto: 38000, fecha: D(-7), estado: 'Pendiente' },
    { id: 'q3', folio: 'COT-0144', clienteId: 'c3', oportunidadId: 'o6', concepto: 'Recordatorios de servicio automáticos', monto: 48000, fecha: D(-5), estado: 'Pendiente' },
    { id: 'q4', folio: 'COT-0139', clienteId: 'c9', oportunidadId: 'o9', concepto: 'CRM inmobiliario', monto: 210000, fecha: D(-20), estado: 'Aceptada' },
    { id: 'q5', folio: 'COT-0131', clienteId: 'c11', oportunidadId: 'o10', concepto: 'Motor de reservas', monto: 150000, fecha: D(-60), estado: 'Rechazada' },
  ];

  const F = (id, folio, proyectoId, concepto, monto, emitida, vence, estado) => ({ id, folio, proyectoId, clienteId: proyectos.find((p) => p.id === proyectoId).clienteId, concepto, monto, emitida: D(emitida), vence: D(vence), estado: estado || 'Enviada' });
  const facturas = [
    F('f1', 'A-0311', 'p1', 'Anticipo 50%', 24000, -31, -24), F('f2', 'A-0329', 'p1', 'Segundo pago 30%', 14400, -7, 8),
    F('f3', 'A-0304', 'p2', 'Anticipo 40%', 66000, -44, -37), F('f4', 'A-0325', 'p2', 'Avance 30%', 49500, -12, 3),
    F('f5', 'A-0271', 'p3', 'Anticipo 40%', 128000, -108, -100), F('f6', 'A-0298', 'p3', 'Avance 30%', 96000, -52, -45), F('f7', 'A-0321', 'p3', 'Pago final 30%', 96000, -20, -5),
    F('f8', 'A-0314', 'p4', 'Anticipo 50%', 36000, -27, -20),
    F('f9', 'A-0331', 'p5', 'Anticipo 40%', 84000, -5, 10),
    F('f10', 'A-0289', 'p6', 'Pago único', 28000, -75, -68),
    F('f11', 'A-0330', 'p7', 'Mantenimiento del mes', 2500, -6, 4),
    F('f12', 'A-0262', 'p9', 'Anticipo 30%', 16500, -150, -143),
    F('f13', 'A-0332', 'p8', 'Anticipo 40%', 56000, 0, 15, 'Borrador'),
  ];
  const G = (facturaId, monto, dia, metodo) => ({ id: 'g' + facturaId + dia, facturaId, monto, fecha: D(dia), metodo: metodo || 'Transferencia' });
  const pagos = [G('f1', 24000, -29), G('f3', 66000, -41), G('f4', 20000, -2), G('f5', 128000, -104), G('f6', 96000, -48), G('f8', 36000, -25), G('f9', 84000, -1), G('f10', 28000, -70), G('f11', 2500, -4, 'Tarjeta'), G('f12', 16500, -147)];

  const X = (concepto, categoria, monto, dia, proyectoId) => ({ id: 'x' + Math.random().toString(36).slice(2, 8), concepto, categoria, monto, fecha: D(dia), proyectoId: proyectoId || '' });
  const gastos = [
    X('Servicios de nube y bases de datos', 'Servicios cloud', 6400, -8), X('Licencias de diseño y prototipado', 'Licencias', 3900, -7), X('Herramientas de desarrollo y repositorios', 'Herramientas', 2800, -7),
    X('Renta de oficina', 'Oficina', 14500, -9), X('Internet y telefonía', 'Oficina', 1900, -6), X('Publicidad en buscadores', 'Marketing', 5200, -4), X('Contabilidad externa', 'Servicios profesionales', 4500, -3),
    X('Mensajes de WhatsApp API', 'APIs', 1850, -5, 'p4'), X('Fotografía del consultorio', 'Subcontratación', 3500, -3, 'p1'), X('Ilustraciones para la app', 'Subcontratación', 12000, -60, 'p3'), X('Pruebas en dispositivos', 'Subcontratación', 9500, -25, 'p3'),
    X('Servidor de pruebas', 'Servicios cloud', 2400, -30, 'p2'), X('Dominio y hosting del cliente', 'Hosting', 1900, -20, 'p1'), X('Dominio y hosting del cliente', 'Hosting', 1700, -110, 'p6'),
  ];

  const R = (id, tipo, nombre, proveedor, costoMes, renovacion, asignadoA, extra) => Object.assign({ id, tipo, nombre, proveedor, costoMes, renovacion: renovacion == null ? '' : D(renovacion), asignadoA: asignadoA || '', estado: 'Activo' }, extra || {});
  const recursosTec = [
    R('r1', 'Computadora', 'MacBook Pro 14"', 'Apple', 0, null, 'e1', { detalle: 'Compra 2025' }), R('r2', 'Computadora', 'MacBook Pro 14"', 'Apple', 0, null, 'e3', { detalle: 'Compra 2025' }), R('r3', 'Computadora', 'MacBook Air 13"', 'Apple', 0, null, 'e2', { detalle: 'Compra 2024' }), R('r4', 'Computadora', 'MacBook Air 13"', 'Apple', 0, null, 'e4', { detalle: 'Compra 2024' }), R('r5', 'Computadora', 'Mac mini', 'Apple', 0, null, 'e5', { detalle: 'Compra 2023' }),
    R('r6', 'Licencia', 'Diseño y prototipado (3 puestos)', 'Proveedor de diseño', 3900, 18), R('r7', 'Software', 'Suite de oficina (5 puestos)', 'Proveedor de ofimática', 1500, 40),
    R('r8', 'Servicio cloud', 'Hosting de aplicaciones', 'Nube principal', 4200, 12), R('r9', 'Servicio cloud', 'Bases de datos administradas', 'Nube principal', 2200, 12),
    R('r10', 'Dominio', 'Dominios de la empresa y clientes (14)', 'Registrador', 950, 5, '', { estado: 'Por renovar' }), R('r11', 'Hosting', 'Sitios de clientes (9)', 'Hosting administrado', 2600, 22),
    R('r12', 'Suscripción', 'Gestor de contraseñas', 'Proveedor de seguridad', 600, 60), R('r13', 'API', 'WhatsApp Business API', 'Proveedor de mensajería', 1850, 9), R('r14', 'API', 'Modelos de lenguaje', 'Proveedor de IA', 3100, 9),
    R('r15', 'Herramienta de desarrollo', 'Repositorios y CI', 'Plataforma de código', 1400, 27), R('r16', 'Herramienta de desarrollo', 'Monitoreo de errores', 'Plataforma de monitoreo', 1400, 33),
  ];

  const recurrentes = [
    { id: 'm1', clienteId: 'c2', concepto: 'Póliza de mantenimiento', monto: 2500, activo: true }, { id: 'm2', clienteId: 'c4', concepto: 'Soporte y hosting de la app de obra', monto: 6500, activo: true },
    { id: 'm3', clienteId: 'c3', concepto: 'Hosting del CRM', monto: 1800, activo: true }, { id: 'm4', clienteId: 'c6', concepto: 'Operación del flujo de pedidos', monto: 1200, activo: true }, { id: 'm5', clienteId: 'c10', concepto: 'Hosting de la tienda', monto: 900, activo: false },
  ];

  const C = (id, proyectoId, descripcion, dia, solicitante, impactoDias, impactoCosto, estado, aprobacion) => ({ id, proyectoId, descripcion, fecha: D(dia), solicitante, impactoDias, impactoCosto, estado, aprobacion: aprobacion || '' });
  const cambios = [
    C('k1', 'p1', 'Formulario de primera visita con antecedentes', -6, 'Dra. Paola Rentería', 2, 4500, 'Aprobado', 'Dra. Paola Rentería'),
    C('k2', 'p3', 'Cuarta ronda de revisiones de interfaz', -22, 'Arq. Daniela Fonseca', 6, 18000, 'Solicitado'),
    C('k3', 'p3', 'Integración con el ERP para importar partidas', -15, 'Arq. Daniela Fonseca', 25, 95000, 'En revisión'),
    C('k4', 'p2', 'Encuesta de satisfacción al entregar el vehículo', -9, 'Ing. Héctor Villaseñor', 4, 12000, 'Aprobado', 'Ing. Héctor Villaseñor'),
    C('k5', 'p2', 'Inventario de refacciones', -3, 'Ing. Héctor Villaseñor', 30, 85000, 'Solicitado'),
    C('k6', 'p4', 'Cobro en línea al confirmar el pedido', -12, 'Martín Preciado', 12, 28000, 'Rechazado', 'Martín Preciado'),
  ];

  const DOC = (id, nombre, tipo, clienteId, proyectoId, dia, peso, ext, visibleCliente) => ({ id, nombre, tipo, clienteId, proyectoId: proyectoId || '', fecha: D(dia), peso, ext, visibleCliente: !!visibleCliente });
  const documentos = [
    DOC('d1', 'Contrato de servicios', 'Contrato', 'c1', 'p1', -33, '412 KB', 'pdf', true), DOC('d2', 'Propuesta sitio y agenda', 'Propuesta', 'c1', 'p1', -40, '2.1 MB', 'pdf', true), DOC('d3', 'Diseño visual v2', 'Diseño', 'c1', 'p1', -18, '18 MB', 'fig', true), DOC('d4', 'Factura A-0311', 'Factura', 'c1', 'p1', -31, '96 KB', 'pdf', true),
    DOC('d5', 'Contrato CRM tres sucursales', 'Contrato', 'c3', 'p2', -46, '520 KB', 'pdf', true), DOC('d6', 'Modelo de datos', 'Documentación técnica', 'c3', 'p2', -30, '1.2 MB', 'pdf', false), DOC('d7', 'Prototipo navegable', 'Entregable', 'c3', 'p2', -28, '—', 'link', true), DOC('d8', 'Cotización COT-0144', 'Cotización', 'c3', '', -5, '180 KB', 'pdf', true),
    DOC('d9', 'Contrato app de obra', 'Contrato', 'c4', 'p3', -112, '680 KB', 'pdf', true), DOC('d10', 'Manual de usuario (borrador)', 'Manual', 'c4', 'p3', -4, '3.4 MB', 'pdf', false), DOC('d11', 'Reporte semanal de ejemplo', 'Entregable', 'c4', 'p3', -12, '820 KB', 'pdf', true), DOC('d12', 'Arquitectura técnica', 'Documentación técnica', 'c4', 'p3', -90, '2.6 MB', 'pdf', false), DOC('d13', 'Factura A-0321', 'Factura', 'c4', 'p3', -20, '98 KB', 'pdf', true),
    DOC('d14', 'Contrato automatización de pedidos', 'Contrato', 'c6', 'p4', -29, '390 KB', 'pdf', true), DOC('d15', 'Ejemplos de pedidos reales', 'Referencia', 'c6', 'p4', -26, '4.8 MB', 'zip', false),
    DOC('d16', 'Contrato CRM inmobiliario', 'Contrato', 'c9', 'p5', -6, '540 KB', 'pdf', true), DOC('d17', 'Propuesta CRM inmobiliario', 'Propuesta', 'c9', 'p5', -20, '3.0 MB', 'pdf', true),
    DOC('d18', 'Propuesta app de reservas', 'Propuesta', 'c5', '', -9, '2.7 MB', 'pdf', true), DOC('d19', 'Cotización COT-0142', 'Cotización', 'c5', '', -9, '170 KB', 'pdf', true),
    DOC('d20', 'Menú de temporada', 'Referencia', 'c2', 'p7', -2, '1.1 MB', 'pdf', false), DOC('d21', 'Póliza de mantenimiento', 'Contrato', 'c2', 'p7', -60, '300 KB', 'pdf', true), DOC('d22', 'Cotización COT-0143', 'Cotización', 'c2', '', -7, '160 KB', 'pdf', true),
  ];

  const AC = (dia, tipo, texto, clienteId, proyectoId, autorId) => ({ id: 'a' + Math.random().toString(36).slice(2, 8), fecha: D(dia), tipo, texto, clienteId: clienteId || '', proyectoId: proyectoId || '', autorId: autorId || 'e1' });
  const actividad = [
    AC(0, 'pago', 'Pago recibido de Inmobiliaria Punto Sur por $84,000', 'c9', 'p5'), AC(0, 'tarea', 'Diego completó la sección Doctores', 'c1', 'p1', 'e3'),
    AC(-1, 'llamada', 'Llamada con Héctor: enviará el archivo de la sucursal Tonalá el viernes', 'c3', 'p2'), AC(-1, 'documento', 'Se subió el borrador del manual de usuario', 'c4', 'p3', 'e2'),
    AC(-2, 'pago', 'Pago parcial de Servicio Automotriz Ruta 80 por $20,000', 'c3', 'p2'), AC(-2, 'correo', 'Regina pidió dividir el pago en cuatro partes', 'c5', '', 'e1'),
    AC(-3, 'cambio', 'Nueva solicitud de cambio: inventario de refacciones', 'c3', 'p2'), AC(-3, 'reunion', 'Entrevista de levantamiento con dirección', 'c9', 'p5'),
    AC(-4, 'nota', 'Ana Sofía llegó por recomendación de Mariscos El Faro', 'c8', '', 'e2'), AC(-4, 'proyecto', 'La app de obra rebasó su fecha de entrega', 'c4', 'p3'),
    AC(-5, 'documento', 'Cotización COT-0144 enviada', 'c3', '', 'e5'), AC(-6, 'proyecto', 'Contrato firmado: CRM inmobiliario', 'c9', 'p5'), AC(-6, 'cambio', 'Cambio aprobado: formulario de primera visita', 'c1', 'p1'),
    AC(-7, 'documento', 'Cotización COT-0143 enviada', 'c2', '', 'e1'), AC(-8, 'correo', 'Recordatorio a La Central: falta el catálogo con precios', 'c6', 'p4', 'e5'), AC(-9, 'reunion', 'Presentación de propuesta a Estudio Pilates Alma', 'c5', '', 'e1'),
    AC(-12, 'llamada', 'Primer contacto con Ibarra & Asociados', 'c7', '', 'e1'), AC(-15, 'reunion', 'Daniela solicitó integrar la app con su ERP', 'c4', 'p3'), AC(-18, 'proyecto', 'El cliente aprobó el diseño visual', 'c1', 'p1', 'e2'),
    AC(-20, 'documento', 'Factura A-0321 enviada por $96,000', 'c4', 'p3'), AC(-30, 'nota', 'Gabriel confirmó que eligieron el motor de la franquicia', 'c11', '', 'e2'), AC(-62, 'proyecto', 'Menú digital y sitio web publicados', 'c2', 'p6', 'e2'),
  ];

  const solicitudes = [
    { id: 's1', clienteId: 'c1', proyectoId: 'p1', fecha: D(-2), texto: '¿Podemos agregar una foto por cada doctor en la sección de equipo?', estado: 'Abierta' },
    { id: 's2', clienteId: 'c4', proyectoId: 'p3', fecha: D(-5), texto: 'El reporte semanal debería incluir el clima del día.', estado: 'En revisión' },
    { id: 's3', clienteId: 'c3', proyectoId: 'p2', fecha: D(-10), texto: 'Cambiar el orden de los campos en la recepción del vehículo.', estado: 'Resuelta' },
  ];

  // 11 meses cerrados; el mes en curso se calcula con pagos y gastos reales
  const ING = [182000, 205000, 171000, 238000, 262000, 219000, 284000, 251000, 306000, 273000, 268000];
  const GAS = [176000, 178000, 181000, 186000, 189000, 192000, 196000, 199000, 204000, 208000, 211000];
  const historial = ING.map((v, i) => ({ ym: YM(11 - i), ingresos: v, gastos: GAS[i] }));

  return { empresa: { nombre: 'AM', moneda: 'MXN' }, equipo, clientes, proyectos, tareas, asignaciones, oportunidades, cotizaciones, facturas, pagos, gastos, recursosTec, recurrentes, cambios, documentos, actividad, solicitudes, historial };
};

/* Estado inicial real: en blanco. Solo existe la persona dueña; todo lo demás lo captura el usuario. */
window.AIDEN_SEED = function () {
  return { empresa: { nombre: 'AM', moneda: 'MXN' },
    equipo: [{ id: 'e1', nombre: 'Alan Martínez', puesto: 'Director', especialidad: '', habilidades: [], capacidad: 40, costoHora: 0, sueldoMes: 0, rendimiento: 1 }],
    clientes: [], proyectos: [], tareas: [], asignaciones: [], oportunidades: [], cotizaciones: [], facturas: [], pagos: [], gastos: [], recursosTec: [], recurrentes: [], cambios: [], documentos: [], actividad: [], solicitudes: [], historial: [] };
};
