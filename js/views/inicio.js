/* Inicio — Command Center: el estado completo de la empresa en menos de 10 segundos. */
(function () {
  'use strict';
  const c = A.calc, f = A.fmt, e = A.esc;
  const pl = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
  const pct = (x) => Math.round(x * 100) + '%';
  const mesNombre = (ym) => f.month(ym, true).split(' ')[0].toLowerCase();
  const TIPO = { pago: 'dollar', tarea: 'check', llamada: 'phone', documento: 'doc', correo: 'mail', cambio: 'repeat', reunion: 'calendar', nota: 'edit', proyecto: 'folder' };
  const TONO = { riesgo: 'red', 'atención': 'orange', bien: 'green' };
  const TIPO_COLOR = { pago: 'green', tarea: 'mint', llamada: 'cyan', documento: 'teal', correo: 'blue', cambio: 'orange', reunion: 'purple', nota: 'brown', proyecto: 'indigo' };

  /* ---------- cifras (todo sale de A.calc) ---------- */
  function modelo() {
    const d = A.data, hoy = A.today(), now = new Date();
    const meses = c.meses(12), ym = meses[11], prev = meses[10], prev2 = meses[9];
    const ing = meses.map(c.ingresosMes), gas = meses.map(c.gastosMes);
    const dia = now.getDate(), diasMes = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const ing12 = A.sum(ing, (x) => x), gas12 = A.sum(gas, (x) => x);
    const tri = ing[8] + ing[9] + ing[10], triPrev = ing[5] + ing[6] + ing[7]; // últimos trimestres cerrados
    const activos = d.proyectos.filter(c.proyActivo);
    const salud = { bien: 0, 'atención': 0, riesgo: 0 }; activos.forEach((p) => salud[c.proySalud(p)]++);
    const orden = { riesgo: 0, 'atención': 1 };
    const atencion = activos.filter((p) => c.proySalud(p) !== 'bien').sort((a, b) => orden[c.proySalud(a)] - orden[c.proySalud(b)] || a.entrega.localeCompare(b.entrega));
    const conCosto = d.proyectos.filter((p) => p.estado !== 'Cancelado' && c.proyCosto(p) > 0);
    const contratado = A.sum(conCosto, c.proyContratado);
    const abiertas = d.oportunidades.filter(c.opAbierta);
    const hace30 = A.addDays(hoy, -30), hace60 = A.addDays(hoy, -60);
    const nuevas = abiertas.filter((o) => o.creada >= hace30);
    const nuevasPrev = d.oportunidades.filter((o) => o.creada >= hace60 && o.creada < hace30).length;
    const cots = d.cotizaciones.filter((q) => q.estado === 'Pendiente');
    const porCobrarN = d.facturas.filter((x) => c.factSaldo(x) > 0);
    const vencidas = d.facturas.filter((x) => c.factEstado(x) === 'Vencida');
    const capacidad = A.sum(d.equipo, (p) => p.capacidad), libre = c.capacidadLibre();
    return {
      hoy, meses, ym, prev, ing, gas, dia, diasMes, ing12, gas12,
      mes: ing[11], mesPrev: ing[10], gasMes: gas[11], gasPrev: gas[10],
      ritmo: ing[10] ? ing[11] / (ing[10] * dia / diasMes) - 1 : null,
      cierrePrev: ing[9] ? ing[10] / ing[9] - 1 : null,
      triDelta: triPrev ? tri / triPrev - 1 : null,
      margen12: ing12 ? (ing12 - gas12) / ing12 : 0,
      margenProy: contratado ? A.sum(conCosto, c.proyUtilidad) / contratado : 0,
      activos, salud, atencion,
      pendientes: d.proyectos.filter((p) => ['Planeación', 'Por iniciar'].includes(p.estado)),
      atrasados: activos.filter(c.proyAtrasado),
      clientesAct: d.clientes.filter((x) => ['Cliente activo', 'Cliente recurrente'].includes(x.estado)),
      abiertas, nuevas, nuevasPrev, cots, porCobrar: c.porCobrar(), porCobrarN, vencido: c.vencido(), vencidas,
      pipeline: c.pipeline(), ponderado: c.pipelinePonderado(), recurrente: c.recurrenteMes(),
      capacidad, libre,
      promedio: A.sum(ing.slice(0, 11), (x) => x) / 11,
      cobroMes: A.sum(porCobrarN.filter((x) => x.vence <= ym + '-31'), c.factSaldo),
      avanceProm: activos.length ? A.sum(activos, (p) => p.avance * c.proyContratado(p)) / (A.sum(activos, c.proyContratado) || 1) : 0,
      tareasAtr: d.tareas.filter(c.tareaAtrasada).sort((a, b) => a.limite.localeCompare(b.limite)),
      porCerrar: abiertas.filter((o) => A.days(hoy, o.cierre) <= 14).sort((a, b) => a.cierre.localeCompare(b.cierre)),
      saturados: d.equipo.map((p) => ({ p, u: c.utilizacion(p), h: c.horasAsignadas(p) })).filter((x) => x.u > 0.9).sort((a, b) => b.u - a.u),
    };
  }

  function razonProyecto(p) {
    const r = [], d = A.days(A.today(), p.entrega), k = c.proyConsumo(p), tarde = c.proyAtrasado(p);
    if (tarde) r.push(pl(-d, 'día', 'días') + ' de atraso');
    if (k > 1) r.push('costo al ' + pct(k) + ' del presupuesto');
    else if (k > p.avance + 0.15) r.push(pct(k) + ' del costo con ' + pct(p.avance) + ' de avance');
    if (!tarde && d <= 10 && p.avance < 0.75) r.push('entrega ' + f.rel(p.entrega) + ' con ' + pct(p.avance) + ' de avance');
    if (p.estado === 'Esperando al cliente') r.push('esperando al cliente');
    return r.join(' · ');
  }

  function seguimiento(m) { // clientes con próxima actividad vencida o de hoy, o con facturas vencidas
    const map = new Map();
    const item = (id) => { if (!map.has(id)) map.set(id, { id, motivos: [], monto: 0, rojo: false }); return map.get(id); };
    m.vencidas.forEach((x) => { const it = item(x.clienteId); it.motivos.push('Factura ' + x.folio + ' venció ' + f.rel(x.vence)); it.monto += c.factSaldo(x); it.rojo = true; });
    m.abiertas.filter((o) => o.proxima && o.proxima.fecha && o.proxima.fecha <= m.hoy).forEach((o) => {
      const it = item(o.clienteId), n = A.days(o.proxima.fecha, m.hoy);
      it.motivos.push(o.proxima.texto + (n === 0 ? ', hoy' : ', pendiente desde ' + f.rel(o.proxima.fecha))); if (n > 0) it.rojo = true;
    });
    return [...map.values()].sort((a, b) => b.rojo - a.rojo || b.monto - a.monto);
  }

  /* ---------- gráfica de ingresos y gastos (propia: tramo punteado para el mes en curso y lectura al pasar) ---------- */
  function grafica(m) {
    const W = 600, H = 200, n = 12, max = Math.max(...m.ing, ...m.gas), hi = max * 1.1 || 1;
    const paso = [25e3, 50e3, 100e3, 200e3, 250e3, 500e3, 1e6, 2e6, 5e6].find((s) => max / s <= 3.6) || 1e7;
    const x = (i) => ((i + 0.5) / n) * W, y = (v) => H * (1 - v / hi);
    const curva = (vals, a, b) => { let s = ''; for (let i = a; i <= b; i++) { if (i === a) s += `M${x(i)},${y(vals[i])}`; else { const cx = (x(i - 1) + x(i)) / 2; s += `C${cx},${y(vals[i - 1])} ${cx},${y(vals[i])} ${x(i)},${y(vals[i])}`; } } return s; };
    const trazo = (vals, color, w) => `<path d="${curva(vals, 0, n - 2)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="${curva(vals, n - 2, n - 1)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="2 5" vector-effect="non-scaling-stroke"/>`;
    const ticks = []; for (let v = paso; v < hi; v += paso) ticks.push(v);
    const grid = ticks.map((v) => `<line x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="rgb(255 255 255/.2)" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('');
    const punto = (i, v, cls) => `<i class="pt ${cls}" style="left:${(x(i) / W) * 100}%;top:${(y(v) / H) * 100}%"></i>`;
    return `<div class="ch" data-chart>
      <div class="ch-plot">
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Ingresos y gastos de los últimos 12 meses">
          <defs><linearGradient id="v-inicio-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
          ${grid}<line x1="0" x2="${W}" y1="${H}" y2="${H}" stroke="rgb(255 255 255/.3)" stroke-width="1" vector-effect="non-scaling-stroke"/>
          <path d="${curva(m.ing, 0, n - 2)}L${x(n - 2)},${H}L${x(0)},${H}Z" fill="url(#v-inicio-area)"/>
          ${trazo(m.gas, 'rgb(255 255 255/.6)', 1.8)}${trazo(m.ing, '#fff', 2.8)}
        </svg>
        ${punto(n - 1, m.gas[n - 1], 'gas now')}${punto(n - 1, m.ing[n - 1], 'now')}
        <i class="rule" hidden></i><i class="pt gas scrub" hidden></i><i class="pt scrub" hidden></i>
      </div>
      <div class="ch-y" aria-hidden="true">${ticks.map((v) => `<span style="top:${(y(v) / H) * 100}%">${e(f.money(v, true).replace(' ', ''))}</span>`).join('')}</div>
      <div class="ch-x" aria-hidden="true">${m.meses.map((k, i) => `<span class="${i === n - 1 ? 'now' : ''}">${e(f.month(k))}</span>`).join('')}</div>
    </div>`;
  }
  const leyenda = '<span class="k"><i></i>Ingresos</span><span class="k gas"><i></i>Gastos</span>';
  function enlazarGrafica(root, m) {
    const ch = root.querySelector('[data-chart]'); if (!ch) return;
    const plot = ch.querySelector('.ch-plot'), read = root.querySelector('[data-read]'), rule = ch.querySelector('.rule');
    const [pg, pi] = ch.querySelectorAll('.pt.scrub'), xs = ch.querySelectorAll('.ch-x span');
    const hi = Math.max(...m.ing, ...m.gas) * 1.1 || 1;
    let cur = -1;
    const show = (i) => {
      if (i === cur) return; cur = i;
      const off = i < 0; rule.hidden = pg.hidden = pi.hidden = off;
      xs.forEach((s, k) => s.classList.toggle('on', k === i));
      if (off) { read.innerHTML = leyenda; return; }
      const left = ((i + 0.5) / 12) * 100 + '%'; rule.style.left = pg.style.left = pi.style.left = left;
      pg.style.top = (1 - m.gas[i] / hi) * 100 + '%'; pi.style.top = (1 - m.ing[i] / hi) * 100 + '%';
      const parcial = i === 11 ? ' al día ' + m.dia : '';
      read.innerHTML = `<b>${e(f.month(m.meses[i], true))}${parcial}</b><span class="k"><i></i>${e(f.money(m.ing[i]))}</span><span class="k gas"><i></i>${e(f.money(m.gas[i]))}</span>`;
    };
    const at = (ev) => { const r = plot.getBoundingClientRect(); show(Math.max(0, Math.min(11, Math.floor(((ev.clientX - r.left) / r.width) * 12)))); };
    plot.addEventListener('pointermove', at); plot.addEventListener('pointerdown', at);
    plot.addEventListener('pointerleave', () => show(-1)); plot.addEventListener('pointercancel', () => show(-1));
  }

  /* ---------- piezas ---------- */
  const kpi = (go, icono, color, l, v, d, tono) => `<button class="kpi" data-go="${go}"><span class="ico" style="--lc:var(--f-${color})">${A.icon(icono)}</span><span class="l">${e(l)}</span><span class="v ${tono || ''}">${v}</span><span class="d">${d}</span></button>`;
  const widget = (go, tono, icono, l, v, d) => `<button class="widget w-${tono}" data-go="${go}"><span class="l">${A.icon(icono)}${e(l)}</span><span class="v">${v}</span><span class="d">${d}</span></button>`;
  const fila = (go, icono, tono, t, s, v, vt) => `<button class="row has-lead" data-go="${go}">${icono === 'avatar' ? A.avatar(t) : `<span class="lead" style="--lc:${tono.startsWith('var') ? tono : 'var(--f-' + (tono || 'blue') + ')'}">${A.icon(icono)}</span>`}<span class="grow"><span class="t clip">${e(t)}</span><span class="s">${e(s)}</span></span>${v ? `<span class="v ${vt || ''}">${e(v)}</span>` : ''}${A.icon('chev', 'chev')}</button>`;
  const bloque = (titulo, cuenta, go, filas, vacio) => `<section class="q"><h3 class="cap"><span>${e(titulo)}</span>${cuenta ? `<button class="more" data-go="${go}">${e(cuenta)}</button>` : ''}</h3><div class="group">${filas.length ? filas.join('') : `<div class="row has-lead ok"><span class="lead green">${A.icon('tick')}</span><span class="t">${e(vacio)}</span></div>`}</div></section>`;

  function render(root) {
    const m = modelo(), d = A.data;
    const h = new Date().getHours(), saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    const nombre = (d.equipo[0]?.nombre || '').split(' ')[0];
    const nAt = m.atencion.length;
    const estado = (nAt ? pl(nAt, 'proyecto necesita', 'proyectos necesitan') + ' atención' : 'Todos los proyectos van en orden') + (m.porCobrar ? ' y hay ' + f.money(m.porCobrar) + ' por cobrar.' : ' y no hay facturas por cobrar.');
    const mesTxt = mesNombre(m.ym), prevTxt = mesNombre(m.prev);
    const frac = m.mesPrev ? m.mes / m.mesPrev : 0;

    /* héroe: gran widget de degradado con la gráfica integrada */
    const hero = `<section class="widget hero">
      <button class="hero-a" data-go="finanzas" aria-label="Ingresos de ${e(mesTxt)}, abrir finanzas">
        <span class="hero-l">${A.icon('chart')}Ingresos de ${e(mesTxt)} <span class="dim">· al día ${m.dia}</span></span>
        <span class="hero-v">${e(f.money(m.mes))}</span>
        <span class="hero-t">${A.trend(m.ritmo)}<span>frente al ritmo de ${e(prevTxt)}</span></span>
        <span class="pace" aria-hidden="true"><i style="width:${Math.min(1, frac) * 100}%"></i><b style="left:${(m.dia / m.diasMes) * 100}%"></b></span>
        <span class="hero-n">${pct(frac)} de lo que ingresó ${e(prevTxt)}, con ${pct(m.dia / m.diasMes)} del mes transcurrido.</span>
        <span class="hero-s"><span><small>${e(prevTxt[0].toUpperCase() + prevTxt.slice(1))} cerró en</small><b>${e(f.money(m.mesPrev))}</b></span><span><small>Promedio mensual</small><b>${e(f.money(m.promedio))}</b></span></span>
      </button>
      <div class="hero-c">
        <div class="hero-ch"><h3>Ingresos y gastos <span class="dim">· 12 meses</span></h3><div class="read" data-read aria-live="off">${leyenda}</div></div>
        ${grafica(m)}
        <p class="hero-foot">El tramo punteado es ${e(mesTxt)}, todavía en curso.</p>
      </div>
    </section>`;

    /* indicadores */
    const venc = m.vencido ? `${e(f.money(m.vencido))} vencidos` : pl(m.porCobrarN.length, 'factura abierta', 'facturas abiertas');
    const dinero = `<h2 class="cap">Dinero</h2><div class="wgs">
      ${widget('finanzas', 'green', 'arrowup', 'Ingresos · 12 meses', e(f.money(m.ing12)), `${A.trend(m.triDelta)} último trimestre cerrado`)}
      ${widget('finanzas', 'orange', 'doc', 'Facturas por cobrar', e(f.money(m.porCobrar)), venc)}
      ${widget('finanzas', 'red', 'card', 'Gastos · ' + mesTxt, e(f.money(m.gasMes)), `${A.trend(m.gasPrev ? m.gasMes / m.gasPrev - 1 : null, { invert: true })} vs. ${e(prevTxt)}`)}
      ${widget('finanzas', 'purple', 'gauge', 'Rentabilidad · 12 meses', pct(m.margen12), `Proyectos a la fecha: ${pct(m.margenProy)}`)}
    </div>`;
    const punto = (n, color, txt) => (n ? `<span class="st"><i class="dot" style="--lc:var(--f-${color})"></i>${n} ${txt}</span>` : '');
    const sal = punto(m.salud.bien, 'green', 'bien') + punto(m.salud['atención'], 'orange', 'atención') + punto(m.salud.riesgo, 'red', 'riesgo');
    const util = m.capacidad ? 1 - m.libre / m.capacidad : 0, cobro = m.mes + m.cobroMes ? m.mes / (m.mes + m.cobroMes) : 0;
    const R = [['finanzas', 'green', 'Cobranza de ' + mesTxt, cobro, `${f.money(m.mes, true)} de ${f.money(m.mes + m.cobroMes, true)}`], ['recursos', 'pink', 'Equipo ocupado', util, `${m.capacidad - m.libre} de ${m.capacidad} h/sem`], ['proyectos', 'indigo', 'Avance de proyectos', m.avanceProm, pl(m.activos.length, 'activo', 'activos')]];
    const anillos = `<svg class="rings" viewBox="0 0 132 132" role="img" aria-label="${R.map((r) => r[2] + ' ' + pct(r[3])).join(', ')}">${R.map((r, i) => { const rad = 58 - i * 15.5, C = 2 * Math.PI * rad, fr = Math.max(0.02, Math.min(1, r[3])); return `<circle cx="66" cy="66" r="${rad}" fill="none" stroke="var(--f-${r[1]})" stroke-opacity=".2" stroke-width="12.5"/><circle cx="66" cy="66" r="${rad}" fill="none" stroke="var(--f-${r[1]})" stroke-width="12.5" stroke-linecap="round" stroke-dasharray="${C * fr} ${C}" transform="rotate(-90 66 66)"/>`; }).join('')}</svg>`;
    const operacion = `<div class="trio">
      <div class="pulso"><h2 class="cap">Pulso de hoy</h2><div class="panel rg">${anillos}<div class="rg-l">${R.map((r) => `<button data-go="${r[0]}"><i class="dot" style="--lc:var(--f-${r[1]})"></i><span class="grow"><span class="t">${e(r[2])}</span><span class="s">${e(r[4])}</span></span><b>${pct(r[3])}</b></button>`).join('')}</div></div></div>
      <div><h2 class="cap">Proyectos y equipo</h2><div class="kpis">
        ${kpi('proyectos', 'folder', 'indigo', 'Proyectos activos', m.activos.length, sal || 'Sin proyectos')}
        ${kpi('proyectos', 'calendar', 'teal', 'Pendientes', m.pendientes.length, 'Planeación o por iniciar')}
        ${kpi('proyectos', 'clock', 'red', 'Atrasados', m.atrasados.length, e(m.atrasados.length ? (m.atrasados.length === 1 ? m.atrasados[0].nombre : 'Fecha de entrega vencida') : 'Todo en fecha'), m.atrasados.length ? 'down' : '')}
        ${kpi('recursos', 'gauge', 'pink', 'Capacidad disponible', `${m.libre} <small>h/sem</small>`, `${pct(util)} del equipo ocupado`)}
      </div></div>
      <div><h2 class="cap">Comercial</h2><div class="kpis">
        ${kpi('clientes', 'people', 'cyan', 'Clientes activos', m.clientesAct.length, `de ${d.clientes.length} en cartera`)}
        ${kpi('pipeline', 'bolt', 'orange', 'Nuevas oportunidades', m.nuevas.length, `30 días · ${m.nuevasPrev} en los previos`)}
        ${kpi('pipeline', 'doc', 'purple', 'Cotizaciones pendientes', m.cots.length, e(f.money(A.sum(m.cots, (q) => q.monto))) + ' por responder')}
        ${kpi('pipeline', 'funnel', 'green', 'Pipeline ponderado', e(f.money(m.ponderado)), `de ${e(f.money(m.pipeline))} abierto`)}
      </div></div>
    </div>`;

    /* Business Overview */
    const util12 = m.ing12 - m.gas12;
    const titular = util12 >= 0
      ? `El negocio es rentable: ${f.money(m.ing12)} de ingresos en 12 meses con ${pct(m.margen12)} de margen.`
      : `El negocio gasta más de lo que ingresa: ${f.money(-util12)} de pérdida en 12 meses.`;
    const detalle = [
      `${mesTxt[0].toUpperCase() + mesTxt.slice(1)} lleva ${f.money(m.mes)} al día ${m.dia}` + (m.ritmo != null ? `, ${pct(Math.abs(m.ritmo))} ${m.ritmo >= 0 ? 'arriba' : 'abajo'} del ritmo de ${prevTxt}.` : '.'),
      m.atrasados.length || m.vencido ? 'Lo urgente: ' + [m.atrasados.length && pl(m.atrasados.length, 'proyecto atrasado', 'proyectos atrasados'), m.vencido && f.money(m.vencido) + ' vencidos por cobrar'].filter(Boolean).join(' y ') + '.' : 'No hay proyectos atrasados ni cobranza vencida.',
    ].join(' ');
    const seg = seguimiento(m);
    const overview = `<section class="ov">
      <h2 class="sec">Business Overview</h2>
      <div class="panel ov-lead"><span class="lead ${util12 >= 0 ? 'green' : 'red'}">${A.icon('chart')}</span><div><span class="ov-q">Cómo va el negocio</span><p class="ov-h">${e(titular)}</p><p class="ov-p">${e(detalle)}</p></div></div>
      <div class="ov-grid">
        ${bloque('Proyectos que necesitan atención', nAt > 3 ? 'Ver los ' + nAt : '', 'proyectos', m.atencion.slice(0, 3).map((p) => fila('proyectos-' + p.id, c.proySalud(p) === 'riesgo' ? 'alert' : 'flag', TONO[c.proySalud(p)], p.nombre, razonProyecto(p), pct(p.avance))), 'Todos los proyectos van en tiempo y en costo')}
        ${bloque('Clientes que requieren seguimiento', seg.length > 3 ? 'Ver los ' + seg.length : '', 'clientes', seg.slice(0, 3).map((s) => fila('clientes-' + s.id, s.monto ? 'dollar' : 'phone', s.monto ? 'red' : 'cyan', A.name.cliente(s.id), s.motivos.join(' · '), s.monto ? f.money(s.monto) : '', 'down')), 'Ningún cliente espera respuesta hoy')}
        ${bloque('Tareas retrasadas', m.tareasAtr.length > 3 ? 'Ver las ' + m.tareasAtr.length : '', 'tareas', m.tareasAtr.slice(0, 3).map((t) => fila('tareas-' + t.id, 'clock', t.estado === 'Bloqueada' ? 'red' : 'orange', t.nombre, [A.name.persona(t.responsableId).split(' ')[0], t.proyectoId ? A.name.proyecto(t.proyectoId) : '', t.estado === 'Bloqueada' ? 'bloqueada' : ''].filter(Boolean).join(' · '), pl(A.days(t.limite, m.hoy), 'día', 'días'))), 'Ninguna tarea pasó su fecha límite')}
        ${bloque('Oportunidades por cerrarse', m.porCerrar.length > 3 ? 'Ver las ' + m.porCerrar.length : '', 'pipeline', m.porCerrar.slice(0, 3).map((o) => fila('pipeline-' + o.id, 'target', A.ETAPA_COLOR[A.ETAPAS.indexOf(o.etapa)] || '', o.titulo, `${o.etapa} · ${pct(o.prob)} · cierra ${f.rel(o.cierre)}`, f.money(o.valor))), 'Ningún cierre previsto en los próximos 14 días')}
        ${bloque('Recursos saturados', '', 'recursos', m.saturados.slice(0, 3).map((s) => fila('recursos-' + s.p.id, 'avatar', '', s.p.nombre, `${s.h} h asignadas de ${s.p.capacidad} por semana`, pct(s.u), s.u > 1 ? 'down' : 'warn')), 'Nadie supera 90% de su capacidad')}
        ${bloque('Ingresos que se esperan', '', 'finanzas', [
          fila('finanzas', 'doc', 'orange', 'Facturas por cobrar', pl(m.porCobrarN.length, 'factura', 'facturas') + (m.vencido ? ' · ' + f.money(m.vencido) + ' vencidos' : ''), f.money(m.porCobrar)),
          fila('pipeline', 'funnel', 'green', 'Pipeline ponderado', `${pl(m.abiertas.length, 'oportunidad abierta', 'oportunidades abiertas')} por ${f.money(m.pipeline)}`, f.money(m.ponderado)),
          fila('finanzas', 'repeat', 'purple', 'Ingreso recurrente', 'Pólizas y servicios activos, cada mes', f.money(m.recurrente)),
        ], '')}
      </div>
    </section>`;

    /* actividad */
    const acts = d.actividad.slice(0, 8);
    const actividad = `<section class="act"><h2 class="sec">Actividad reciente</h2>${acts.length ? `<div class="panel feed">${[acts.slice(0, Math.ceil(acts.length / 2)), acts.slice(Math.ceil(acts.length / 2))].map((col) => `<div class="feed-col">${col.map((a) => {
      const go = a.proyectoId ? 'proyectos-' + a.proyectoId : a.clienteId ? 'clientes-' + a.clienteId : '';
      const quien = a.clienteId ? A.name.cliente(a.clienteId) : a.proyectoId ? A.name.proyecto(a.proyectoId) : '';
      return `<${go ? `button data-go="${go}"` : 'div'} class="ev"><span class="lead ${TIPO_COLOR[a.tipo] || 'gray'}">${A.icon(TIPO[a.tipo] || 'edit')}</span><span class="grow"><span class="t">${e(a.texto)}</span><span class="s">${e(quien)}</span></span><time>${e(f.rel(a.fecha))}</time></${go ? 'button' : 'div'}>`;
    }).join('')}</div>`).join('')}</div>` : `<div class="panel">${A.empty('clock', 'Sin actividad todavía', 'Aquí verás pagos, llamadas, cambios y avances.')}</div>`}</section>`;

    root.innerHTML = `<div class="v-inicio"><h1 class="lt">${e(saludo)}${nombre ? ', ' + e(nombre) : ''}</h1><p class="lt-sub">${e(estado)}</p>${hero}${dinero}${operacion}<div class="lower">${overview}${actividad}</div></div>`;
    enlazarGrafica(root, m);
  }

  /* ---------- acciones rápidas ---------- */
  const ACCIONES = [
    [['clientes', 'people', 'Nuevo cliente', ''], ['pipeline', 'funnel', 'Nueva oportunidad', ''], ['proyectos', 'folder', 'Nuevo proyecto', ''], ['tareas', 'check', 'Nueva tarea', '']],
    [['finanzas', 'dollar', 'Registrar pago', 'pago'], ['finanzas', 'card', 'Registrar gasto', 'gasto', 'var(--f-pink)']],
  ];
  function add() {
    A.sheet({
      title: 'Acciones rápidas',
      html: `<div class="v-inicio-acc">${ACCIONES.map((g) => `<div class="group">${g.map(([vista, icono, texto, alta, color]) => `<button class="row has-lead" data-acc="${vista}" data-alta="${alta}"><span class="lead" style="--lc:${color || A.color(vista)}">${A.icon(icono)}</span><span class="t grow">${texto}</span>${A.icon('chev', 'chev')}</button>`).join('')}</div>`).join('')}</div>`,
      onOpen(el, close) {
        el.addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-acc]'); if (!b) return;
          const vista = b.dataset.acc; close();
          if (b.dataset.alta) A.ui[vista].alta = b.dataset.alta; // pista para finanzas: 'pago' | 'gasto'
          A.go(vista);
          setTimeout(() => { const v = A.views[vista]; if (A.route().name === vista && v && v.add) v.add(''); }, 380); // abre el alta del módulo, si existe
        });
      },
    });
  }


  /* ---------- Inicio sencillo. Referencias: Wallet (tarjeta de dinero), Recordatorios (mosaicos de color
     con el número grande y lista con círculos para marcar) y Salud (tarjetas blancas con título de color). ---------- */
  const solo = () => (A.data.equipo || []).length <= 1;
  function renderResumen(root) {
    const d = A.data, hoy = A.today(), P = A.prosp, ok = P && P.ready(); if (P && !ok) P.start();
    const n = (k) => (ok ? P.cnt(k) : 0);
    const act = d.proyectos.filter(c.proyActivo), abiertas = d.tareas.filter((t) => t.estado !== 'Hecha');
    const hoyT = abiertas.filter((t) => t.limite && t.limite <= hoy), vend = A.sum(act, c.proyContratado), gas = A.sum(act, c.proyCosto), neto = vend - gas, deben = c.teDeben();
    const mos = (go, ic, col, l, v) => `<a class="rm" data-go="${go}" href="#${go}" style="--lc:var(--f-${col})"><span class="ic">${A.icon(ic)}</span><span class="v num">${v}</span><span class="l">${e(l)}</span></a>`;
    // Lo que sigue: el siguiente paso de cada proyecto y lo que piden hoy los prospectos.
    const sig = act.map((p) => { const t = d.tareas.filter((x) => x.proyectoId === p.id && x.estado !== 'Hecha').sort((a, b) => ((a.limite || '9') < (b.limite || '9') ? -1 : 1))[0]; return t && { p, t }; }).filter(Boolean);
    const fila = (go, col, t, s, late) => `<a class="row rr" data-go="${go}" href="#${go}"><span class="lead" style="--lc:var(--f-${col})"></span><span class="grow"><span class="t">${e(t)}</span><span class="s ${late ? 'down' : ''}">${e(s)}</span></span>${A.icon('chev', 'chev')}</a>`;
    const pasos = sig.map(({ p, t }) => { const late = c.tareaAtrasada(t), why = A.porquePaso(t);
      return `<div class="row rr"><button class="hit" data-paso="${t.id}" aria-label="Marcar como hecho"><span class="check"></span></button><a class="grow" data-go="proyectos-${p.id}" href="#proyectos-${p.id}"><span class="t">${e(t.nombre)}</span><span class="s ${late ? 'down' : ''}">${e(A.name.cliente(p.clienteId))} · ${late ? 'venció ' : 'límite '}${e(f.rel(t.limite))}</span>${why ? `<span class="w">${e(why)}</span>` : ''}</a></div>`; });
    const avisos = [
      n('respondio') ? fila('prospectos', 'green', pl(n('respondio'), 'prospecto te respondió', 'prospectos te respondieron'), 'Contéstales hoy y mándales su propuesta') : '',
      n('seguir') ? fila('prospectos', 'purple', pl(n('seguir'), 'seguimiento para hoy', 'seguimientos para hoy'), 'Ya pasaron 3 días sin respuesta') : '',
      n('porenviar') ? fila('prospectos', 'blue', pl(n('porenviar'), 'mensaje por enviar', 'mensajes por enviar'), 'Prospectos nuevos de tu lote') : '',
    ].filter(Boolean);
    const cobrosP = d.proyectos.filter((p) => c.proyDebe(p) > 0 && (p.estado === 'Finalizado' || p.avance >= 1)).map((p) => fila('proyectos-' + p.id, 'green', 'Cobrar ' + f.money(c.proyDebe(p)) + ' a ' + A.name.cliente(p.clienteId), 'Ya terminaste ' + p.nombre + ' y falta ese pago'));
    const lista = pasos.concat(cobrosP, avisos);
    const proy = act.map((p) => { const u = c.proyUtilidad(p), late = c.proyAtrasado(p);
      return `<a class="hc" data-go="proyectos-${p.id}" href="#proyectos-${p.id}"><span class="k">${A.icon('folder')}${e(A.name.cliente(p.clienteId))}<i>${e(late ? 'Atrasado' : 'Entrega ' + f.rel(p.entrega))}</i>${A.icon('chev', 'chev')}</span><span class="n">${e(p.nombre)}</span><span class="b"><span class="num big">${pct(p.avance)}</span><span class="muted">de avance · ${c.proyDebe(p) ? 'te debe ' + e(f.money(c.proyDebe(p))) : 'neto ' + e(f.money(u))}</span></span><span class="bar"><i style="width:${Math.round(p.avance * 100)}%"></i></span></a>`; }).join('');
    root.innerHTML = `<div class="v-inicio rsm">
      <p class="rs-date">${e(f.date(hoy, true))}</p><h1 class="lt">Resumen</h1>
      <a class="wc" data-go="finanzas" href="#finanzas"><span class="wk">Neto para ti<i>${act.length ? pl(act.length, 'proyecto activo', 'proyectos activos') : 'sin proyectos activos'}</i></span><span class="wv hero-v num">${e(f.money(neto))}</span>
        <span class="wr"><span><i>Vendido</i><b class="num">${e(f.money(vend))}</b></span><span><i>Cobrado</i><b class="num">${e(f.money(A.sum(act, c.proyCobrado)))}</b></span><span><i>Te deben</i><b class="num">${e(f.money(deben))}</b></span></span></a>
      <div class="rm-grid">${mos('prospectos', 'send', 'blue', 'Por enviar', ok ? n('porenviar') : '·')}${mos('prospectos', 'tick', 'green', 'Respondieron', ok ? n('respondio') : '·')}${mos('proyectos', 'folder', 'indigo', 'Proyectos', act.length)}${mos('tareas', 'check', hoyT.length ? 'red' : 'orange', hoyT.length ? 'Tareas para hoy' : 'Tareas pendientes', hoyT.length || abiertas.length)}</div>
      <div class="sec cb-sec">Ahora toca${lista.length ? `<button class="btn more" data-cal>${A.icon('bell')}Recordármelo</button>` : ''}</div>
      ${lista.length ? `<div class="group">${lista.join('')}</div>` : `<div class="group"><div class="row rr"><span class="lead" style="--lc:var(--f-green)"></span><span class="grow"><span class="t">Todo al día</span><span class="s">No hay nada urgente. Buen momento para escribirle a prospectos nuevos.</span></span></div></div>`}
      <div class="cap">Tus proyectos</div>
      ${proy || `<div class="group"><div class="row rr"><span class="grow"><span class="t">Aún no tienes proyectos</span><span class="s">Cuando un prospecto acepte, márcalo como Ganado y aquí aparece con sus pasos.</span></span></div></div>`}</div>`;
    root.firstElementChild.addEventListener('click', (ev) => { const b = ev.target.closest('[data-paso]'); if (!b) return; ev.preventDefault(); ev.stopPropagation();
      const t = d.tareas.find((x) => x.id === b.dataset.paso); if (!t || b.dataset.busy) return; b.dataset.busy = 1; b.querySelector('.check').classList.add('on');
      setTimeout(() => A.pasoHecho(t, true), 420); });
    const cal = root.querySelector('[data-cal]'); if (cal) cal.onclick = () => A.calendario(A.pendientes());
  }

  A.view('inicio', { title: 'Inicio', icon: 'home', render: (root, param) => (solo() ? renderResumen(root) : render(root, param)), add });
})();
