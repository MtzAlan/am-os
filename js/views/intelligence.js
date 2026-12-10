/* AM Intelligence — asistente ejecutivo.
   Análisis: 100 % reglas sobre A.data (sin IA). Pregunta a AM: usa un modelo real solo si la página lo tiene
   (claude.use('sample')); si no, responde las preguntas sugeridas con cálculos y lo dice. Nada simulado. */
(function () {
  'use strict';
  const c = A.calc, f = A.fmt, e = A.esc;
  const pl = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
  const pct = (x) => Math.round(x * 100) + '%';
  const lista = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);
  const mesNombre = (ym) => f.month(ym, true).split(' ')[0].toLowerCase();
  const SEV = { riesgo: { icon: 'alert', tone: 'red', n: 0, uno: 'riesgo', varios: 'riesgos' }, 'atención': { icon: 'flag', tone: 'orange', n: 1, uno: 'punto de atención', varios: 'puntos de atención' }, bien: { icon: 'tick', tone: 'green', n: 2, uno: 'en orden', varios: 'en orden' } };
  const CATS = ['Proyectos', 'Costos y rentabilidad', 'Equipo', 'Clientes', 'Comercial', 'Control de alcance'];
  const CAT_ICO = { Proyectos: ['folder', 'indigo'], 'Costos y rentabilidad': ['dollar', 'green'], Equipo: ['gauge', 'pink'], Clientes: ['people', 'cyan'], Comercial: ['funnel', 'orange'], 'Control de alcance': ['layers', 'teal'] };
  const NOTA_CALC = 'Respuestas calculadas con tus datos. La conversación libre se activa al conectar un modelo de IA.';
  const NOTA_IA = 'Respuestas de un modelo de IA a partir de un resumen de tus datos. Verifica las cifras antes de decidir.';

  /* ---------- hechos (todo con A.calc) ---------- */
  function hechos() {
    const d = A.data, hoy = A.today(), now = new Date();
    const meses = c.meses(12), ym = meses[11], ing = meses.map(c.ingresosMes), gas = meses.map(c.gastosMes);
    const ing12 = A.sum(ing, (x) => x), gas12 = A.sum(gas, (x) => x);
    const dia = now.getDate(), diasMes = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const activos = d.proyectos.filter(c.proyActivo);
    const porSalud = (s) => activos.filter((p) => c.proySalud(p) === s);
    const abiertas = d.oportunidades.filter(c.opAbierta);
    const equipo = d.equipo.map((p) => { const h = c.horasAsignadas(p); return { p, h, u: c.utilizacion(p), libre: Math.max(0, p.capacidad - h) }; });
    const pendientesCambio = d.cambios.filter((k) => ['Solicitado', 'En revisión'].includes(k.estado) && c.proyActivo(A.get.proyecto(k.proyectoId) || { estado: 'Cancelado' }));
    const seg = new Map();
    const it = (id) => { if (!seg.has(id)) seg.set(id, { id, motivos: [], monto: 0, rojo: false }); return seg.get(id); };
    const vencidas = d.facturas.filter((x) => c.factEstado(x) === 'Vencida');
    vencidas.forEach((x) => { const s = it(x.clienteId); s.motivos.push('factura ' + x.folio + ' vencida ' + f.rel(x.vence)); s.monto += c.factSaldo(x); s.rojo = true; });
    abiertas.filter((o) => o.proxima && o.proxima.fecha && o.proxima.fecha <= hoy).forEach((o) => { const s = it(o.clienteId), n = A.days(o.proxima.fecha, hoy); s.motivos.push(o.proxima.texto.toLowerCase() + (n ? ', pendiente desde ' + f.rel(o.proxima.fecha) : ', hoy')); if (n) s.rojo = true; });
    return {
      d, hoy, ym, mes: mesNombre(ym), dia, diasMes, finMes: ym + '-' + String(diasMes).padStart(2, '0'), ing12, gas12, margen12: ing12 ? (ing12 - gas12) / ing12 : 0, ingMes: ing[11], gasMes: gas[11],
      activos, riesgo: porSalud('riesgo'), atencion: porSalud('atención'), bien: porSalud('bien'),
      atrasados: activos.filter(c.proyAtrasado).sort((a, b) => a.entrega.localeCompare(b.entrega)),
      tareasAtr: d.tareas.filter(c.tareaAtrasada).sort((a, b) => a.limite.localeCompare(b.limite)),
      bloqueadas: d.tareas.filter((t) => t.estado === 'Bloqueada'),
      porCobrar: c.porCobrar(), vencido: c.vencido(), vencidas, facturas: d.facturas.filter((x) => c.factSaldo(x) > 0).sort((a, b) => a.vence.localeCompare(b.vence)),
      abiertas, pipeline: c.pipeline(), ponderado: c.pipelinePonderado(),
      porCerrar: abiertas.filter((o) => A.days(hoy, o.cierre) <= 14).sort((a, b) => a.cierre.localeCompare(b.cierre)),
      equipo, libre: c.capacidadLibre(), capacidad: A.sum(d.equipo, (p) => p.capacidad),
      pendientesCambio, seguimiento: [...seg.values()].sort((a, b) => b.rojo - a.rojo || b.monto - a.monto),
    };
  }
  function razon(p) {
    const r = [], d = A.days(A.today(), p.entrega), k = c.proyConsumo(p), tarde = c.proyAtrasado(p);
    if (tarde) r.push(pl(-d, 'día', 'días') + ' de atraso');
    if (k > 1) r.push('costo al ' + pct(k) + ' del presupuesto');
    else if (k > p.avance + 0.15) r.push(pct(k) + ' del costo con ' + pct(p.avance) + ' de avance');
    if (!tarde && d <= 10 && p.avance < 0.75) r.push('entrega ' + f.rel(p.entrega) + ' con ' + pct(p.avance) + ' de avance');
    if (p.estado === 'Esperando al cliente') r.push('esperando al cliente');
    return r.join(' · ');
  }

  /* ---------- análisis por reglas ---------- */
  function analizar(F) {
    const out = [], d = F.d;
    const add = (cat, sev, t, s, go, peso) => out.push({ cat, sev, t, s, go, peso: peso || 0 });

    // Proyectos: estado, retrasos, riesgos
    F.atrasados.forEach((p) => add('Proyectos', 'riesgo', `${p.nombre} lleva ${pl(A.days(p.entrega, F.hoy), 'día', 'días')} de atraso`, `Debía entregarse el ${f.date(p.entrega)} · avance ${pct(p.avance)} · ${p.estado.toLowerCase()} · ${A.name.cliente(p.clienteId)}`, 'proyectos-' + p.id, c.proyContratado(p)));
    F.activos.filter((p) => !c.proyAtrasado(p) && A.days(F.hoy, p.entrega) <= 10 && p.avance < 0.75).forEach((p) => add('Proyectos', 'atención', `${p.nombre} se entrega ${f.rel(p.entrega)} con ${pct(p.avance)} de avance`, (p.estado === 'Esperando al cliente' ? 'Detenido por el cliente' + (p.dependencias[0] ? ': falta ' + p.dependencias[0].toLowerCase() : '') : 'Estado: ' + p.estado.toLowerCase()) + ` · ${A.name.cliente(p.clienteId)}`, 'proyectos-' + p.id, c.proyContratado(p)));
    if (F.tareasAtr.length) { const t = F.tareasAtr[0]; add('Proyectos', F.tareasAtr.length > 5 ? 'riesgo' : 'atención', pl(F.tareasAtr.length, 'tarea pasó su fecha límite', 'tareas pasaron su fecha límite'), `La más antigua: ${t.nombre} (${A.name.persona(t.responsableId).split(' ')[0]}), ${pl(A.days(t.limite, F.hoy), 'día', 'días')} tarde` + (F.bloqueadas.length ? ` · ${pl(F.bloqueadas.length, 'tarea bloqueada', 'tareas bloqueadas')}` : ''), 'tareas', 5e4); }
    const altos = F.activos.map((p) => ({ p, r: p.riesgos.filter((r) => r.nivel === 'Alta') })).filter((x) => x.r.length).sort((a, b) => b.r.length - a.r.length);
    if (altos.length) { const n = A.sum(altos, (x) => x.r.length); add('Proyectos', 'atención', `${pl(n, 'riesgo alto abierto', 'riesgos altos abiertos')} en ${pl(altos.length, 'proyecto', 'proyectos')}`, `${altos[0].p.nombre}: ${altos[0].r[0].t.toLowerCase()}`, 'proyectos-' + altos[0].p.id, 4e4); }
    if (F.bien.length) add('Proyectos', 'bien', pl(F.bien.length, 'proyecto va en tiempo y en costo', 'proyectos van en tiempo y en costo'), lista(F.bien.slice(0, 4).map((p) => p.nombre)) + (F.bien.length > 4 ? ' y ' + (F.bien.length - 4) + ' más' : ''), 'proyectos');

    // Costos y rentabilidad
    F.activos.filter((p) => c.proyConsumo(p) > 1).forEach((p) => add('Costos y rentabilidad', 'riesgo', `${p.nombre} rebasó su costo presupuestado`, `${f.money(c.proyCosto(p))} gastados de ${f.money(p.presupuestoCosto)} (${pct(c.proyConsumo(p))}) con ${pct(p.avance)} de avance`, 'proyectos-' + p.id, c.proyCosto(p) - p.presupuestoCosto + 1e5));
    F.activos.filter((p) => c.proyConsumo(p) <= 1 && c.proyConsumo(p) > p.avance + 0.15).forEach((p) => add('Costos y rentabilidad', 'atención', `${p.nombre} gasta más rápido de lo que avanza`, `${pct(c.proyConsumo(p))} del costo (${f.money(c.proyCosto(p))} de ${f.money(p.presupuestoCosto)}) con ${pct(p.avance)} de avance`, 'proyectos-' + p.id, c.proyCosto(p)));
    add('Costos y rentabilidad', F.margen12 < 0.1 ? 'riesgo' : F.margen12 < 0.2 ? 'atención' : 'bien', `Margen de ${pct(F.margen12)} en los últimos 12 meses`, `Ingresos ${f.money(F.ing12)} · gastos ${f.money(F.gas12)} · utilidad ${f.money(F.ing12 - F.gas12)}`, 'finanzas', 3e4);
    const avanzados = F.activos.filter((p) => p.avance >= 0.5).sort((a, b) => c.proyMargen(a) - c.proyMargen(b));
    if (avanzados.length && c.proyMargen(avanzados[0]) < 0.4) { const p = avanzados[0]; add('Costos y rentabilidad', c.proyMargen(p) < 0.2 ? 'riesgo' : 'atención', `${p.nombre} es el proyecto menos rentable: ${pct(c.proyMargen(p))}`, `Utilidad de ${f.money(c.proyUtilidad(p))} sobre ${f.money(c.proyContratado(p))} contratados, a la fecha`, 'proyectos-' + p.id, 2e4); }
    const pasadas = d.tareas.filter((t) => t.estado !== 'Hecha' && t.est >= 8 && t.real > t.est * 1.25).sort((a, b) => (b.real - b.est) - (a.real - a.est));
    if (pasadas.length) { const t = pasadas[0]; add('Costos y rentabilidad', 'atención', `${t.nombre} lleva ${f.hours(t.real)} de ${f.hours(t.est)} estimadas`, `${pct(t.real / t.est - 1)} arriba de lo estimado · ${A.name.persona(t.responsableId)}${t.proyectoId ? ' · ' + A.name.proyecto(t.proyectoId) : ''}`, 'tareas-' + t.id, 1e4); }

    // Equipo: asignación de recursos
    const conLibres = F.equipo.filter((x) => x.libre >= 4).sort((a, b) => b.libre - a.libre);
    F.equipo.filter((x) => x.u > 1).forEach((x) => add('Equipo', x.u > 1.2 ? 'riesgo' : 'atención', `Libera ${f.hours(x.h - x.p.capacidad)} de ${x.p.nombre}: está al ${pct(x.u)}`, `${x.h} h asignadas de ${x.p.capacidad} por semana` + (conLibres.length ? ` · con horas libres: ${lista(conLibres.filter((y) => y.p.id !== x.p.id).slice(0, 3).map((y) => `${y.p.nombre.split(' ')[0]} (${y.libre} h)`))}` : ' · nadie más tiene horas libres'), 'recursos-' + x.p.id, 6e4));
    F.equipo.filter((x) => x.u > 0.9 && x.u <= 1).forEach((x) => add('Equipo', 'atención', `${x.p.nombre} está al ${pct(x.u)} de su capacidad`, `${x.h} h asignadas de ${x.p.capacidad}: sin margen para imprevistos ni trabajo nuevo`, 'recursos-' + x.p.id, 1e4));
    if (F.libre > 0) add('Equipo', 'bien', `${F.libre} h libres por semana en el equipo`, conLibres.length ? lista(conLibres.slice(0, 3).map((y) => `${y.p.nombre} ${y.libre} h`)) : 'Repartidas en pocas horas por persona', 'recursos');

    // Clientes: seguimiento
    F.seguimiento.forEach((s) => add('Clientes', s.rojo ? 'riesgo' : 'atención', s.monto ? `${A.name.cliente(s.id)} debe ${f.money(s.monto)} vencidos` : `${A.name.cliente(s.id)} espera seguimiento`, s.motivos.map((x) => x[0].toUpperCase() + x.slice(1)).join(' · '), 'clientes-' + s.id, s.monto + 2e4));
    const sinResp = d.solicitudes.filter((s) => s.estado === 'Abierta');
    if (sinResp.length) add('Clientes', 'atención', pl(sinResp.length, 'solicitud de cliente sin responder', 'solicitudes de clientes sin responder'), `${A.name.cliente(sinResp[0].clienteId)}, ${f.rel(sinResp[0].fecha)}: «${sinResp[0].texto}»`, 'clientes-' + sinResp[0].clienteId, 5e3);
    if (!F.seguimiento.length && !sinResp.length) add('Clientes', 'bien', 'Ningún cliente espera respuesta', 'Sin facturas vencidas ni actividades comerciales atrasadas', 'clientes');

    // Comercial: oportunidades
    const top = [...F.abiertas].sort((a, b) => b.valor * b.prob - a.valor * a.prob).slice(0, 3);
    if (top.length) add('Comercial', 'bien', `Mayor valor esperado: ${top[0].titulo}`, top.map((o) => `${o.titulo.split(',')[0]} ${f.money(o.valor * o.prob, true)}`).join(' · ') + ' (valor × probabilidad)', 'pipeline-' + top[0].id);
    if (F.porCerrar.length) add('Comercial', 'atención', `${pl(F.porCerrar.length, 'oportunidad cierra', 'oportunidades cierran')} en los próximos 14 días`, `${f.money(A.sum(F.porCerrar, (o) => o.valor))} en juego, ${f.money(A.sum(F.porCerrar, (o) => o.valor * o.prob))} ponderado · la más próxima: ${F.porCerrar[0].titulo}, ${f.rel(F.porCerrar[0].cierre)}`, 'pipeline', 3e4);
    const cotViejas = d.cotizaciones.filter((q) => q.estado === 'Pendiente' && A.days(q.fecha, F.hoy) >= 7).sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (cotViejas.length) add('Comercial', 'atención', pl(cotViejas.length, 'cotización lleva', 'cotizaciones llevan') + ' una semana o más sin respuesta', cotViejas.map((q) => `${q.folio} ${A.name.cliente(q.clienteId)}, ${f.money(q.monto)}, ${A.days(q.fecha, F.hoy)} días`).join(' · '), 'pipeline', 2e4);
    const sinPaso = F.abiertas.filter((o) => !o.proxima || !o.proxima.fecha);
    if (sinPaso.length) add('Comercial', 'atención', pl(sinPaso.length, 'oportunidad estancada', 'oportunidades estancadas') + ': sin próxima actividad', sinPaso.map((o) => `${o.titulo} (${A.name.cliente(o.clienteId)}), ${f.money(o.valor)}`).join(' · '), 'pipeline-' + sinPaso[0].id, 1e4);

    // Control de alcance
    const porProy = new Map(); F.pendientesCambio.forEach((k) => { if (!porProy.has(k.proyectoId)) porProy.set(k.proyectoId, []); porProy.get(k.proyectoId).push(k); });
    porProy.forEach((ks, id) => { const costo = A.sum(ks, (k) => k.impactoCosto), dias = A.sum(ks, (k) => k.impactoDias); add('Control de alcance', costo >= 1e5 ? 'riesgo' : 'atención', `${A.name.proyecto(id)}: ${pl(ks.length, 'cambio solicitado', 'cambios solicitados')} sin aprobar`, `Impacto de ${f.money(costo)} y ${dias} días si se hacen sin cotizar · ${ks.map((k) => k.descripcion).join(' · ')}`, 'proyectos-' + id, costo); });
    F.activos.filter((p) => p.alcance.revisiones.incluidas > 0 && p.alcance.revisiones.usadas > p.alcance.revisiones.incluidas).forEach((p) => add('Control de alcance', 'atención', `${p.nombre} excedió sus revisiones`, `${p.alcance.revisiones.usadas} rondas usadas de ${p.alcance.revisiones.incluidas} incluidas: la adicional debe cotizarse como cambio`, 'proyectos-' + p.id, 4e4));
    const limpios = F.activos.filter((p) => !porProy.has(p.id) && p.alcance.revisiones.usadas <= p.alcance.revisiones.incluidas);
    if (limpios.length) add('Control de alcance', 'bien', pl(limpios.length, 'proyecto se mantiene', 'proyectos se mantienen') + ' dentro de su alcance', 'Sin cambios pendientes y dentro de las revisiones incluidas', 'proyectos');

    return out.sort((a, b) => SEV[a.sev].n - SEV[b.sev].n || b.peso - a.peso);
  }

  function resumen(F) {
    const urgente = F.atrasados[0] || F.riesgo[0] || F.atencion[0];
    const sat = F.equipo.filter((x) => x.u > 1).sort((a, b) => b.u - a.u)[0];
    return [
      `${A.data.empresa.nombre} ingresó ${f.money(F.ing12)} en los últimos 12 meses con ${pct(F.margen12)} de margen; ${F.mes} lleva ${f.money(F.ingMes)} al día ${F.dia}.`,
      `Hay ${pl(F.activos.length, 'proyecto activo', 'proyectos activos')}: ${F.riesgo.length} en riesgo y ${F.atencion.length} que ${F.atencion.length === 1 ? 'requiere' : 'requieren'} atención` + (urgente ? `; el más urgente es ${urgente.nombre} (${razon(urgente).split(' · ')[0]}).` : '.'),
      `Por cobrar hay ${f.money(F.porCobrar)}` + (F.vencido ? `, de los cuales ${f.money(F.vencido)} están vencidos` : ', nada vencido') + `; el pipeline abierto suma ${f.money(F.pipeline)} (${f.money(F.ponderado)} ponderado).`,
      `El equipo tiene ${F.libre} h libres por semana` + (sat ? `, pero ${sat.p.nombre} está al ${pct(sat.u)}.` : ' y nadie está sobreasignado.'),
    ];
  }

  /* ---------- preguntas sugeridas: cada una tiene su respuesta calculada ---------- */
  const fila = (go, icon, tone, t, s, v) => ({ go, icon, tone, t, s, v });
  const PREGUNTAS = [
    { q: '¿Qué proyectos están en riesgo?', ico: ['folder', 'indigo'], calc(F) {
      const ps = [...F.riesgo, ...F.atencion];
      return { texto: ps.length ? `${pl(F.riesgo.length, 'proyecto está', 'proyectos están')} en riesgo y ${pl(F.atencion.length, 'necesita', 'necesitan')} atención, de ${F.activos.length} activos.` : `Ninguno: los ${F.activos.length} proyectos activos van en tiempo y en costo.`,
        filas: ps.map((p) => fila('proyectos-' + p.id, SEV[c.proySalud(p)].icon, SEV[c.proySalud(p)].tone, p.nombre, razon(p), pct(p.avance))) };
    } },
    { q: '¿Cuánto espero cobrar este mes?', ico: ['dollar', 'green'], calc(F) {
      const fs = F.facturas.filter((x) => x.vence <= F.finMes), total = A.sum(fs, c.factSaldo);
      const ops = F.abiertas.filter((o) => o.cierre <= F.finMes);
      return { texto: `${f.money(total)} en ${pl(fs.length, 'factura que vence', 'facturas que vencen')} antes de que termine ${F.mes}` + (F.vencido ? `; ${f.money(F.vencido)} ya están vencidos.` : '.') + (ops.length ? ` Además, ${pl(ops.length, 'oportunidad tiene', 'oportunidades tienen')} cierre previsto este mes por ${f.money(A.sum(ops, (o) => o.valor))} (${f.money(A.sum(ops, (o) => o.valor * o.prob))} ponderado), todavía sin facturar.` : ''),
        filas: fs.map((x) => { const st = c.factEstado(x); return fila('finanzas', 'doc', st === 'Vencida' ? 'red' : '', `${x.folio} · ${A.name.cliente(x.clienteId)}`, `${x.concepto} · ${st === 'Vencida' ? 'venció ' : 'vence '}${f.rel(x.vence)}`, f.money(c.factSaldo(x))); }) };
    } },
    { q: '¿Quién tiene disponibilidad esta semana?', ico: ['gauge', 'pink'], calc(F) {
      const eq = [...F.equipo].sort((a, b) => (b.p.capacidad - b.h) - (a.p.capacidad - a.h)), con = eq.filter((x) => x.libre > 0), sobre = eq.filter((x) => x.u > 1);
      return { texto: (con.length ? `El equipo tiene ${F.libre} h libres por semana. ${lista(con.slice(0, 2).map((x) => `${x.p.nombre} (${x.libre} h)`))} ${con.length === 1 ? 'es quien' : 'son quienes'} más disponibilidad ${con.length === 1 ? 'tiene' : 'tienen'}.` : 'Nadie tiene horas libres esta semana.') + (sobre.length ? ` ${lista(sobre.map((x) => x.p.nombre))} ${sobre.length === 1 ? 'está sobreasignado' : 'están sobreasignados'} por ${f.hours(A.sum(sobre, (x) => x.h - x.p.capacidad))}.` : ''),
        filas: eq.map((x) => fila('recursos-' + x.p.id, 'gauge', x.u > 1 ? 'red' : x.u > 0.9 ? 'orange' : 'green', x.p.nombre, `${x.p.puesto} · ${x.h} de ${x.p.capacidad} h asignadas`, x.u > 1 ? '−' + f.hours(x.h - x.p.capacidad) : f.hours(x.libre) + ' libres')) };
    } },
    { q: '¿Qué clientes necesitan seguimiento?', ico: ['people', 'cyan'], calc(F) {
      const s = F.seguimiento;
      return { texto: s.length ? `${pl(s.length, 'cliente necesita', 'clientes necesitan')} seguimiento hoy` + (F.vencido ? `, con ${f.money(F.vencido)} de cobranza vencida.` : '.') : 'Ninguno: no hay facturas vencidas ni actividades comerciales atrasadas.',
        filas: s.map((x) => fila('clientes-' + x.id, x.monto ? 'dollar' : 'phone', x.rojo ? 'red' : 'orange', A.name.cliente(x.id), x.motivos.map((m) => m[0].toUpperCase() + m.slice(1)).join(' · '), x.monto ? f.money(x.monto) : '')) };
    } },
    { q: 'Prepara un reporte ejecutivo', ico: ['doc', 'purple'], calc(F) {
      const H = analizar(F), urg = H.filter((h) => h.sev !== 'bien').slice(0, 5);
      const sec = (cat) => H.filter((h) => h.cat === cat && h.sev !== 'bien').slice(0, 3).map((h) => `• ${h.t}. ${h.s}.`).join('\n') || '• Sin pendientes.';
      return { copiar: true, texto: [`Reporte ejecutivo · ${A.data.empresa.nombre} · ${f.date(F.hoy, true)}`, resumen(F).join(' '), 'Prioridades\n' + (urg.map((h, i) => `${i + 1}. ${h.t}.`).join('\n') || 'Sin pendientes urgentes.'), ...CATS.map((cat) => cat + '\n' + sec(cat))].join('\n\n'), filas: [] };
    } },
  ];

  /* ---------- contexto compacto para el modelo ---------- */
  function contexto(F) {
    const r2 = (x) => Math.round(x * 100) / 100;
    return {
      hoy: F.hoy, moneda: 'MXN',
      finanzas: { ingresos12m: F.ing12, gastos12m: F.gas12, margen12m: r2(F.margen12), ingresosMesEnCurso: F.ingMes, gastosMesEnCurso: F.gasMes, diaDelMes: F.dia, porCobrar: F.porCobrar, vencido: F.vencido, recurrenteMensual: c.recurrenteMes(), pipelineAbierto: F.pipeline, pipelinePonderado: Math.round(F.ponderado) },
      proyectos: F.activos.map((p) => ({ nombre: p.nombre, cliente: A.name.cliente(p.clienteId), estado: p.estado, salud: c.proySalud(p), avance: p.avance, entrega: p.entrega, contratado: c.proyContratado(p), margenALaFecha: r2(c.proyMargen(p)), consumoDeCosto: r2(c.proyConsumo(p)), revisiones: p.alcance.revisiones.usadas + '/' + p.alcance.revisiones.incluidas })),
      facturasPorCobrar: F.facturas.map((x) => ({ folio: x.folio, cliente: A.name.cliente(x.clienteId), saldo: c.factSaldo(x), vence: x.vence, estado: c.factEstado(x) })),
      oportunidades: F.abiertas.map((o) => ({ titulo: o.titulo, cliente: A.name.cliente(o.clienteId), etapa: o.etapa, valor: o.valor, probabilidad: o.prob, cierre: o.cierre, proxima: o.proxima && o.proxima.fecha ? o.proxima.texto + ' (' + o.proxima.fecha + ')' : null })),
      equipo: F.equipo.map((x) => ({ nombre: x.p.nombre, puesto: x.p.puesto, horasSemana: x.p.capacidad, asignadas: x.h, utilizacion: r2(x.u), libres: x.libre })),
      tareasAtrasadas: F.tareasAtr.map((t) => ({ nombre: t.nombre, proyecto: t.proyectoId ? A.name.proyecto(t.proyectoId) : null, responsable: A.name.persona(t.responsableId), limite: t.limite, estado: t.estado })),
      cambiosSinAprobar: F.pendientesCambio.map((k) => ({ proyecto: A.name.proyecto(k.proyectoId), descripcion: k.descripcion, costo: k.impactoCosto, dias: k.impactoDias, estado: k.estado })),
    };
  }
  const prompt = (q) => 'Eres AM Intelligence, el asistente ejecutivo de una agencia de software mexicana. Responde en español de México, breve y directo (máximo seis renglones o una lista corta), en texto plano sin Markdown, con cifras en pesos mexicanos (MXN) y nombres concretos. Usa únicamente los datos del JSON siguiente; si la respuesta no está en ellos, dilo. No inventes cifras.\n\nDatos:\n' + JSON.stringify(contexto(hechos())) + '\n\nPregunta: ' + q;

  /* ---------- Pregunta a AM: pintado en vivo (sin A.render) ---------- */
  const ui = () => A.ui.intelligence;
  const $ = (sel) => document.querySelector('.v-intelligence ' + sel);
  async function copiar(texto, ok) { try { await navigator.clipboard.writeText(texto); A.toast(ok); } catch (err) { A.toast('No se pudo copiar. Selecciona el texto y cópialo a mano.'); } }

  function pintarModo() {
    const form = $('[data-ask]'), nota = $('[data-nota]'); if (!form) return;
    const ia = !!ui().sample;
    form.hidden = !ia; nota.textContent = ia ? NOTA_IA : NOTA_CALC;
  }
  function pintarRespuesta() {
    const box = $('[data-ans]'); if (!box) return;
    const a = ui().ans; box.hidden = !a; if (!a) { box.textContent = ''; return; }
    box.innerHTML = `<div class="ans-q"></div><div class="ans-t"></div>${a.filas && a.filas.length ? `<div class="group">${a.filas.map((r) => `<button class="row has-lead" data-go="${r.go}"><span class="lead ${r.tone}">${A.icon(r.icon)}</span><span class="grow"><span class="t">${e(r.t)}</span><span class="s">${e(r.s)}</span></span>${r.v ? `<span class="v">${e(r.v)}</span>` : ''}${A.icon('chev', 'chev')}</button>`).join('')}</div>` : ''}<div class="ans-f"><span class="ans-m"></span>${a.estado === 'listo' && a.texto ? '<button class="btn plain" data-copiar-ans>Copiar</button>' : ''}</div>`;
    box.querySelector('.ans-q').textContent = a.q;
    box.querySelector('.ans-m').textContent = a.estado === 'error' ? a.error : a.estado === 'listo' ? (a.modo === 'ia' ? 'Generado con IA' + (a.truncada ? ' · respuesta recortada' : '') : 'Calculado con tus datos') : '';
    box.querySelector('.ans-m').classList.toggle('err', a.estado === 'error');
    pintarTexto();
    document.querySelectorAll('.v-intelligence [data-q]').forEach((b) => b.classList.toggle('on', a.chip === +b.dataset.q));
  }
  function pintarTexto() {
    const t = $('.ans-t'), a = ui().ans; if (!t || !a) return;
    t.textContent = a.texto || (a.estado === 'pensando' ? 'Pensando…' : ''); // siempre textContent: la respuesta del modelo nunca es HTML
    t.classList.toggle('pensando', a.estado === 'pensando' && !a.texto); t.classList.toggle('reporte', !!a.copiar);
  }
  function responderCalc(i) { const r = PREGUNTAS[i].calc(hechos()); ui().ans = Object.assign({ q: PREGUNTAS[i].q, chip: i, modo: 'calc', estado: 'listo' }, r); pintarRespuesta(); }
  async function responderIA(q, chip) {
    const u = ui(); if (u.busy || !u.sample) return;
    const a = (u.ans = { q, chip, modo: 'ia', estado: 'pensando', texto: '' }); u.busy = true; pintarRespuesta();
    const vivo = () => ui().ans === a;
    try {
      const r = await u.sample(prompt(q), { cache: false, onText: ({ text }) => { if (!vivo()) return; a.texto = text; pintarTexto(); } });
      a.texto = (r && r.text) || a.texto; a.truncada = !!(r && r.truncated); a.estado = 'listo';
    } catch (err) {
      const code = err && err.code;
      if (code === 'not_granted') { u.sample = null; u.negado = true; pintarModo(); if (vivo()) { if (chip != null) { u.busy = false; responderCalc(chip); return; } u.ans = null; } A.toast('Sin permiso para usar el modelo. Sigues con respuestas calculadas.'); }
      else { a.estado = 'error'; a.texto = (err && err.text) || a.texto; a.error = code === 'rate_limited' ? 'Se alcanzó el límite de consultas por ahora. Intenta de nuevo en unos minutos.' : 'No se pudo obtener la respuesta. Intenta de nuevo.'; }
    } finally { u.busy = false; if (ui().ans === a || !ui().ans) pintarRespuesta(); const b = $('.ask-send'); if (b) b.disabled = false; }
  }
  function conectarModelo() { // claude.use puede tardar: se pinta primero el modo calculado y se mejora al resolver
    const u = ui(); if (u.pedido || !window.claude || typeof window.claude.use !== 'function') return; u.pedido = true;
    Promise.resolve().then(() => window.claude.use('sample')).then((s) => { if (s && !u.negado) { u.sample = s; pintarModo(); } }).catch(() => {});
  }

  /* ---------- vista ---------- */
  function render(root) {
    const u = ui(), F = hechos(), H = analizar(F), R = resumen(F);
    const n = { riesgo: 0, 'atención': 0, bien: 0 }; H.forEach((h) => n[h.sev]++);
    const filtro = u.filtro || 'todo', vis = H.filter((h) => filtro === 'todo' || h.sev === filtro);
    const sub = n.riesgo || n['atención'] ? [n.riesgo && pl(n.riesgo, 'riesgo', 'riesgos'), n['atención'] && pl(n['atención'], 'punto de atención', 'puntos de atención')].filter(Boolean).join(' y ') + ' en tus datos de hoy.' : 'Todo en orden en tus datos de hoy.';
    const grupos = CATS.map((cat) => [cat, vis.filter((h) => h.cat === cat)]).filter((g) => g[1].length);
    root.innerHTML = `<div class="v-intelligence">
      <h1 class="lt">Intelligence</h1><p class="lt-sub">${e(sub)}</p>
      <div class="lay">
        <section class="widget w-ai res">
          <div class="res-h"><span class="res-g">${A.icon('sparkles')}</span><h3>Resumen ejecutivo</h3><span class="res-d">${e(f.date(F.hoy, true))}</span></div>
          <p class="res-t">${R.map((s, i) => `<span class="${i ? '' : 'first'}">${e(s)}</span>`).join(' ')}</p>
          <div class="res-f"><span class="tally">${['riesgo', 'atención', 'bien'].map((s) => `<span><i class="dot" style="--lc:var(--f-${SEV[s].tone})"></i>${n[s]} ${n[s] === 1 ? SEV[s].uno : SEV[s].varios}</span>`).join('')}</span><button class="res-b" data-copiar>${A.icon('doc')}Copiar resumen</button></div>
        </section>
        <section class="panel ask">
          <div class="ask-h"><span class="lead ai glyph">${A.icon('sparkles')}</span><div><h3>Pregunta a AM</h3><p class="small muted">Sobre proyectos, cobranza, equipo y ventas.</p></div></div>
          <form class="ask-f" data-ask hidden><input class="ask-in" name="q" autocomplete="off" maxlength="400" placeholder="Escribe tu pregunta" aria-label="Pregunta a AM"><button class="ask-send" aria-label="Enviar pregunta">${A.icon('arrowup')}</button></form>
          <div class="chips">${PREGUNTAS.map((p, i) => `<button class="chip" data-q="${i}"><span class="lead" style="--lc:var(--f-${p.ico[1]})">${A.icon(p.ico[0])}</span>${e(p.q)}</button>`).join('')}</div>
          <div class="ans" data-ans aria-live="polite" hidden></div>
          <p class="foot-note" data-nota>${NOTA_CALC}</p>
        </section>
        <section class="ana">
          <div class="ana-h"><h2 class="sec">Análisis</h2>${A.seg('filtro', [['todo', 'Todo ' + H.length], ['riesgo', 'Riesgo ' + n.riesgo], ['atención', 'Atención ' + n['atención']], ['bien', 'Bien ' + n.bien]], filtro)}</div>
          ${grupos.length ? grupos.map(([cat, hs]) => `<h3 class="cap"><span class="lead" style="--lc:var(--f-${CAT_ICO[cat][1]})">${A.icon(CAT_ICO[cat][0])}</span>${e(cat)}<span class="cnt">${hs.length}</span></h3><div class="group">${hs.map((h) => `<button class="row has-lead" data-go="${h.go}"><span class="lead ${SEV[h.sev].tone}">${A.icon(SEV[h.sev].icon)}</span><span class="grow"><span class="t">${e(h.t)}</span><span class="s">${e(h.s)}</span></span>${A.icon('chev', 'chev')}</button>`).join('')}</div>`).join('') : `<div class="group">${A.empty('tick', 'Nada en esta categoría', 'Cambia el filtro para ver el resto de los hallazgos.')}</div>`}
          <p class="foot-note">Hallazgos calculados con reglas fijas sobre tus datos, sin IA. Se actualizan con cada cambio.</p>
        </section>
      </div></div>`;

    root.querySelector('.v-intelligence').addEventListener('click', (ev) => {
      const seg = ev.target.closest('[data-seg="filtro"] button'); if (seg) { u.filtro = seg.dataset.v; A.render(); return; }
      if (ev.target.closest('[data-copiar]')) { copiar(resumen(hechos()).join(' '), 'Resumen copiado'); return; }
      if (ev.target.closest('[data-copiar-ans]')) { const a = u.ans; if (a) copiar(a.texto, a.copiar ? 'Reporte copiado' : 'Respuesta copiada'); return; }
      const chip = ev.target.closest('[data-q]'); if (chip) { const i = +chip.dataset.q; if (u.sample) responderIA(PREGUNTAS[i].q, i); else if (!u.busy) responderCalc(i); }
    });
    root.querySelector('[data-ask]').addEventListener('submit', (ev) => {
      ev.preventDefault(); const inp = ev.target.elements.q, q = inp.value.trim(); if (!q || u.busy || !u.sample) return;
      inp.value = ''; responderIA(q, null);
    });
    pintarModo(); pintarRespuesta(); conectarModelo();
  }

  A.view('intelligence', { title: 'Intelligence', icon: 'sparkles', render });
})();
