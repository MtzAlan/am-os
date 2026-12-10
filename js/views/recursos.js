/* AM OS — Recursos: quién está ocupado, quién tiene disponibilidad y qué cuesta más. */
(function () {
  'use strict';
  const { esc, fmt, calc, sum } = A;
  const TIPOS = ['Computadora', 'Licencia', 'Software', 'Servicio cloud', 'Dominio', 'Hosting', 'Suscripción', 'API', 'Herramienta de desarrollo'];
  const TIPO_ICON = { Computadora: 'laptop', Licencia: 'key', Software: 'box', 'Servicio cloud': 'cloud', Dominio: 'globe', Hosting: 'layers', 'Suscripción': 'repeat', API: 'bolt', 'Herramienta de desarrollo': 'cpu' };
  // Categorías de gasto que son el pago de un recurso tecnológico: ya se cuentan en Tecnología.
  const CAT_TEC = ['Servicios cloud', 'Licencias', 'Herramientas', 'APIs', 'Hosting'];
  const TIPO_COLOR = { Computadora: 'gray', Licencia: 'orange', Software: 'blue', 'Servicio cloud': 'cyan', Dominio: 'green', Hosting: 'indigo', 'Suscripción': 'pink', API: 'purple', 'Herramienta de desarrollo': 'teal' };
  const tcol = (t) => `var(--f-${TIPO_COLOR[t] || 'gray'})`;
  const SHADE = ['var(--f-pink)', 'var(--f-indigo)', 'var(--f-orange)'];
  const OPC = ['var(--f-orange)', 'var(--f-yellow)', 'var(--f-brown)', 'var(--f-mint)', 'var(--f-teal)', 'var(--f-gray)'];
  const pcol = (p) => { const i = A.data.proyectos.indexOf(p); return A.palette[(i < 0 ? 0 : i) % A.palette.length]; };
  // Anillos concéntricos estilo Fitness: [{f, color}], del exterior al interior.
  function rings(items, size, stroke, center) {
    const c = size / 2;
    return `<span class="rings" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${items.map((d, i) => { const r = (size - stroke) / 2 - i * (stroke + 3), len = 2 * Math.PI * r, f = Math.max(0.001, Math.min(1, d.f));
      return `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${d.color}" stroke-opacity=".2" stroke-width="${stroke}"/><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${len * f} ${len}"/>`; }).join('')}</svg>${center ? `<b class="num">${center}</b>` : ''}</span>`;
  }

  const ui = () => A.ui.recursos;
  const tone = (u) => (u > 1 ? 'red' : u >= 0.85 ? 'orange' : 'green');
  const toneCls = { red: 'down', orange: 'warn', green: 'up' };
  const pct = (u) => Math.round(u * 100) + '%';
  const first = (n) => String(n).split(' ')[0];
  const activos = () => A.data.proyectos.filter(calc.proyActivo);
  const asgDe = (e) => A.data.asignaciones.filter((a) => a.personaId === e.id && a.horasSemana > 0).map((a) => ({ a, p: A.get.proyecto(a.proyectoId) })).filter((x) => x.p && calc.proyActivo(x.p)).sort((x, y) => y.a.horasSemana - x.a.horasSemana);
  const reales = (e) => sum(A.data.tareas.filter((t) => t.responsableId === e.id), (t) => t.real);
  const libres = (e) => Math.max(0, e.capacidad - calc.horasAsignadas(e));
  const tecMes = () => sum(A.data.recursosTec, (r) => r.costoMes);
  const porRenovar = (r) => r.estado === 'Por renovar' || (r.renovacion && A.days(A.today(), r.renovacion) <= 15);

  // Barra de carga: la pista llega a 125 % y una marca fina señala el 100% de la capacidad.
  function load(u, scale) {
    const s = scale || 1.25;
    return `<div class="load ${tone(u)}"><i style="width:${Math.min(100, (u / s) * 100)}%"></i><b style="left:${(1 / s) * 100}%"></b></div>`;
  }

  /* ---------- indicador de utilización ---------- */
  function hero() {
    const eq = A.data.equipo, asig = sum(eq, calc.horasAsignadas), cap = sum(eq, (e) => e.capacidad), u = cap ? asig / cap : 0;
    const sat = eq.filter((e) => calc.utilizacion(e) > 1), free = calc.capacidadLibre(), ok = eq.length - sat.length;
    const top = [...eq].sort((a, b) => libres(b) - libres(a))[0], conR = eq.filter((e) => e.rendimiento), rend = conR.length ? sum(conR, (e) => e.rendimiento) / conR.length : 0;
    const nom = calc.nominaMes(), tec = tecMes();
    return `<section class="hero"><div class="panel hero-main">${rings([{ f: u, color: 'var(--f-pink)' }, { f: eq.length ? ok / eq.length : 0, color: 'var(--f-green)' }, { f: rend, color: 'var(--f-cyan)' }], 150, 15)}
        <div class="grow"><div class="l">Utilización del equipo</div><div class="big num">${Math.round(u * 100)}% <span>${fmt.num(asig)} de ${fmt.num(cap)} h</span></div>
        <div class="rl"><div><i class="dot" style="--lc:var(--f-pink)"></i><span class="grow">Horas asignadas</span><b class="num">${Math.round(u * 100)}%</b></div><div><i class="dot" style="--lc:var(--f-green)"></i><span class="grow">Dentro de su capacidad</span><b class="num">${ok} de ${eq.length}</b></div><div><i class="dot" style="--lc:var(--f-cyan)"></i><span class="grow">Rendimiento promedio</span><b class="num">${Math.round(rend * 100)}%</b></div></div></div></div>
      <div class="hero-w">
        <button class="widget w-teal" data-tab="equipo"><span class="l">${A.icon('clock')}Horas libres</span><span class="v">${fmt.num(free)} h</span><span class="d">${top && libres(top) > 0 ? esc(first(top.nombre)) + ' tiene ' + fmt.num(libres(top)) + ' h' : 'por semana'}</span></button>
        <button class="widget ${sat.length ? 'w-red' : 'w-green'}" data-tab="equipo"><span class="l">${A.icon(sat.length ? 'alert' : 'check')}Saturados</span><span class="v">${sat.length}</span><span class="d">${sat.length ? esc(sat.map((e) => first(e.nombre) + ' ' + pct(calc.utilizacion(e))).join(', ')) : 'nadie arriba de 100%'}</span></button>
        <button class="widget w-purple" data-tab="costos"><span class="l">${A.icon('dollar')}Costo mensual</span><span class="v">${fmt.money(nom + tec)}</span><span class="d">nómina ${fmt.money(nom, true)} + tecnología ${fmt.money(tec, true)}</span></button>
      </div></section>`;
  }
  function hallazgo() {
    const eq = A.data.equipo; if (!eq.length) return 'Aún no hay colaboradores.';
    const sat = eq.filter((e) => calc.utilizacion(e) > 1), top = [...eq].sort((a, b) => libres(b) - libres(a))[0];
    const a = sat.length ? (sat.length === 1 ? `${sat[0].nombre} está saturado (${pct(calc.utilizacion(sat[0]))}).` : `${sat.length} personas están saturadas.`) : 'Nadie está saturado.';
    return a + (libres(top) > 0 ? ` ${top.nombre} tiene la mayor disponibilidad: ${fmt.num(libres(top))} h libres por semana.` : ' No queda capacidad libre.');
  }

  /* ---------- Equipo ---------- */
  function tabEquipo() {
    const eq = A.data.equipo; if (!eq.length) return A.empty('people', 'Sin colaboradores', 'Agrega al primero con el botón +.');
    const so = ui().sort || 'carga', dir = ui().dir || -1;
    const val = { nombre: (e) => e.nombre, carga: calc.utilizacion, libres, reales, proyectos: (e) => asgDe(e).length, rend: (e) => e.rendimiento || 0 }[so];
    const rows = [...eq].sort((a, b) => (so === 'nombre' ? String(val(a)).localeCompare(val(b)) * dir : (val(a) - val(b)) * dir));
    const scale = Math.max(1.25, ...eq.map(calc.utilizacion));
    const th = (k, l, cls) => `<th data-sort="${k}" class="${cls || ''} ${so === k ? 'sorted' : ''}">${l}${so === k ? (dir > 0 ? ' ↑' : ' ↓') : ''}</th>`;
    const tabla = `<div class="table-wrap only-d"><table class="t team"><thead><tr>${th('nombre', 'Colaborador')}${th('carga', 'Carga semanal', 'w-load')}${th('libres', 'Disponibles', 'n')}${th('reales', 'Utilizadas', 'n')}${th('proyectos', 'Proyectos', 'n')}${th('rend', 'Rendimiento', 'n')}<th></th></tr></thead><tbody>${rows.map((e) => {
      const u = calc.utilizacion(e), h = calc.horasAsignadas(e), t = tone(u);
      return `<tr data-go="recursos-${esc(e.id)}"><td><div class="who">${A.avatar(e.nombre)}<div><b>${esc(e.nombre)}</b><div class="small muted">${esc(e.puesto)} · ${esc(e.especialidad)}</div><div class="skills">${(e.habilidades || []).map((s) => `<span>${esc(s)}</span>`).join('')}</div></div></div></td>
        <td><div class="load-h"><span class="num"><b>${fmt.num(h)}</b> de ${fmt.num(e.capacidad)} h</span><span class="num ${toneCls[t]}">${pct(u)}</span></div>${load(u, scale)}</td>
        <td class="n">${fmt.hours(libres(e))}</td><td class="n">${fmt.hours(reales(e))}</td><td class="n">${asgDe(e).length}</td><td class="n">${e.rendimiento ? pct(e.rendimiento) : '—'}</td><td class="n">${A.icon('chev', 'chev')}</td></tr>`; }).join('')}</tbody></table></div>`;
    const lista = `<div class="group only-m">${rows.map((e) => { const u = calc.utilizacion(e), t = tone(u), n = asgDe(e).length;
      return `<button class="row prow" data-go="recursos-${esc(e.id)}">${A.avatar(e.nombre)}<span class="grow"><span class="t clip">${esc(e.nombre)}</span><span class="s clip">${esc(e.puesto)}</span></span><span class="pc num ${toneCls[t]}">${pct(u)}</span>${A.icon('chev', 'chev')}
        <span class="below">${load(u, scale)}<span class="xs muted num">${fmt.num(calc.horasAsignadas(e))} de ${fmt.num(e.capacidad)} h · ${fmt.num(libres(e))} h libres · ${n} ${n === 1 ? 'proyecto' : 'proyectos'}</span></span></button>`; }).join('')}</div>`;
    return `${tabla}${lista}<p class="foot-note">Carga: horas asignadas por semana en proyectos activos. La marca señala el 100% de la capacidad. Utilizadas: horas reales registradas en tareas.</p>${mapa()}`;
  }
  function mapa() {
    const eq = A.data.equipo, ps = activos().filter((p) => A.data.asignaciones.some((a) => a.proyectoId === p.id && a.horasSemana > 0));
    if (!ps.length) return '';
    const hrs = (e, p) => sum(A.data.asignaciones.filter((a) => a.personaId === e.id && a.proyectoId === p.id), (a) => a.horasSemana);
    const hi = Math.max(1, ...eq.flatMap((e) => ps.map((p) => hrs(e, p))));
    return `<h2 class="sec">Mapa de carga</h2><div class="table-wrap"><table class="t heat"><thead><tr><th>Horas por semana</th>${ps.map((p) => `<th class="n" data-go="proyectos-${esc(p.id)}" title="${esc(p.nombre)}"><span class="pn clip"><i class="dot" style="--lc:${pcol(p)}"></i>${esc(p.nombre)}</span><span class="pc clip">${esc(A.name.cliente(p.clienteId))}</span></th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${eq.map((e) => { const u = calc.utilizacion(e);
      return `<tr data-go="recursos-${esc(e.id)}"><td><div class="who sm">${A.avatar(e.nombre, 'sm')}<b class="clip"><span class="only-d">${esc(e.nombre)}</span><span class="only-m">${esc(first(e.nombre))}</span></b></div></td>${ps.map((p) => { const h = hrs(e, p); return `<td class="n">${h ? `<span class="cell" style="background:color-mix(in srgb,${pcol(p)} ${Math.round(14 + 46 * (h / hi))}%,transparent)">${fmt.num(h)}</span>` : '<span class="cell nil">·</span>'}</td>`; }).join('')}<td class="n"><b class="${toneCls[tone(u)]}">${fmt.num(calc.horasAsignadas(e))}</b><span class="faint"> / ${fmt.num(e.capacidad)}</span></td></tr>`; }).join('')}
      <tr class="tot"><td class="muted">Horas del proyecto</td>${ps.map((p) => `<td class="n">${fmt.num(sum(eq, (e) => hrs(e, p)))}</td>`).join('')}<td class="n"><b>${fmt.num(sum(eq, calc.horasAsignadas))}</b><span class="faint"> / ${fmt.num(sum(eq, (e) => e.capacidad))}</span></td></tr></tbody></table></div>`;
  }

  /* ---------- Tecnología ---------- */
  function tabTec() {
    const rs = A.data.recursosTec; if (!rs.length) return A.empty('cpu', 'Sin recursos tecnológicos', 'Agrega el primero con el botón +.');
    const mes = tecMes(), ren = rs.filter(porRenovar).sort((a, b) => (a.renovacion || '').localeCompare(b.renovacion || ''));
    const tipos = [...TIPOS, ...new Set(rs.map((r) => r.tipo).filter((t) => !TIPOS.includes(t)))].filter((t) => rs.some((r) => r.tipo === t));
    const quien = (r) => (r.asignadoA ? A.name.persona(r.asignadoA) : 'Todo el equipo');
    return `<div class="figs"><div><span class="ico" style="--lc:var(--f-indigo)">${A.icon('card')}</span><span class="l">Total mensual</span><span class="v num">${fmt.money(mes)}</span></div><div><span class="ico" style="--lc:var(--f-purple)">${A.icon('calendar')}</span><span class="l">Total anual</span><span class="v num">${fmt.money(mes * 12)}</span></div><div><span class="ico" style="--lc:var(--f-orange)">${A.icon('repeat')}</span><span class="l">Por renovar pronto</span><span class="v num ${ren.length ? 'warn' : ''}">${ren.length}</span><span class="d clip">${ren.length ? esc(ren[0].nombre) + (ren[0].renovacion ? ', ' + fmt.rel(ren[0].renovacion) : '') : 'nada en los próximos 15 días'}</span></div></div>
    <div class="table-wrap"><table class="t stack tec"><thead><tr><th>Recurso</th><th>Proveedor</th><th>Asignado a</th><th>Renovación</th><th class="n">Costo mensual</th></tr></thead>${tipos.map((tp) => { const g = rs.filter((r) => r.tipo === tp), st = sum(g, (r) => r.costoMes);
      return `<tbody><tr class="gh"><td colspan="6"><div class="ghi"><span class="gl"><span class="lead" style="--lc:${tcol(tp)}">${A.icon(TIPO_ICON[tp] || 'box')}</span>${esc(tp)}</span><span class="num">${st ? fmt.money(st) + ' al mes' : ''}</span></div></td></tr>${g.map((r) => { const w = porRenovar(r);
        const rv = r.renovacion ? `<span class="${w ? 'warn' : ''}">${w ? '<b>' + esc(fmt.rel(r.renovacion)) + '</b>' : esc(fmt.rel(r.renovacion))}</span>` : '<span class="faint">—</span>';
        return `<tr data-res="${esc(r.id)}"><td><b>${esc(r.nombre)}</b>${r.detalle ? `<span class="small faint only-d"> · ${esc(r.detalle)}</span>` : ''}</td><td class="hide-m muted">${esc(r.proveedor || '—')}</td><td class="hide-m muted">${esc(quien(r))}</td><td class="hide-m">${rv}${r.estado === 'Por renovar' ? ' ' + A.pill('Por renovar', 'orange') : ''}</td>
          <td class="n">${r.costoMes ? fmt.money(r.costoMes) : '<span class="faint">—</span>'}</td><td class="sub only-m">${esc(r.proveedor || '')} · ${esc(quien(r))}${r.renovacion ? ` · <span class="${w ? 'warn' : ''}">renueva ${esc(fmt.rel(r.renovacion))}</span>` : ''}</td></tr>`; }).join('')}</tbody>`; }).join('')}</table></div>
    <p class="foot-note">Toca un recurso para editarlo. Los equipos comprados no generan costo mensual.</p>`;
  }

  /* ---------- Costos ---------- */
  function costos() {
    const ym = A.ym(A.today());
    const per = A.data.equipo.filter((e) => e.sueldoMes).map((e) => ({ label: e.nombre, value: e.sueldoMes, k: 0 }));
    const tec = TIPOS.concat([...new Set(A.data.recursosTec.map((r) => r.tipo))].filter((t) => !TIPOS.includes(t))).map((t) => ({ label: t, value: sum(A.data.recursosTec.filter((r) => r.tipo === t), (r) => r.costoMes), k: 1, c: tcol(t) })).filter((x) => x.value);
    const gs = A.data.gastos.filter((g) => A.ym(g.fecha) === ym && !CAT_TEC.includes(g.categoria));
    const op = [...new Set(gs.map((g) => g.categoria))].map((c) => ({ label: c, value: sum(gs.filter((g) => g.categoria === c), (g) => g.monto), k: 2 }));
    [per, tec, op].forEach((l) => l.sort((a, b) => b.value - a.value)); op.forEach((x, i) => { x.c = OPC[i % OPC.length]; });
    return { per, tec, op, tot: [sum(per, (x) => x.value), sum(tec, (x) => x.value), sum(op, (x) => x.value)] };
  }
  function tabCostos() {
    const c = costos(), total = sum(c.tot, (x) => x) || 1, names = ['Personal', 'Tecnología', 'Gastos operativos'];
    const all = [...c.per, ...c.tec, ...c.op].sort((a, b) => b.value - a.value);
    const hb = (items, own) => (items.length ? A.chart.hbar(items.map((d) => ({ label: d.label, value: d.value, color: (own && d.c) || SHADE[d.k], text: fmt.money(d.value) })), { max: items[0].value }) : '<p class="small faint">Sin registros este mes.</p>');
    const ps = A.data.proyectos.filter((p) => p.estado !== 'Cancelado').sort((a, b) => calc.proyConsumo(b) - calc.proyConsumo(a));
    const mt = (m) => (m < 0 ? 'down' : m < 0.25 ? 'warn' : '');
    return `<div class="cols c12"><div class="panel"><div class="panel-h"><h3>Costo mensual por categoría</h3></div><div class="split">${A.chart.donut(c.tot.map((v, i) => ({ label: names[i], value: v, color: SHADE[i] })), { size: 168, stroke: 22, center: `<b class="num">${fmt.money(total, true)}</b><br><span class="xs muted">al mes</span>` })}
        <div class="leg">${c.tot.map((v, i) => `<div><i style="background:${SHADE[i]}"></i><span class="grow">${names[i]}</span><span class="num">${fmt.money(v)}</span><span class="num faint pc">${fmt.pct(v / total)}</span></div>`).join('')}</div></div></div>
      <div class="panel"><div class="panel-h"><h3>Mayores costos</h3><span class="small faint">al mes</span></div>${hb(all.slice(0, 10))}<p class="foot-note">${all[0] ? `${esc(all[0].label)} es el costo más alto: ${fmt.pct(all[0].value / total)} del total.` : ''}</p></div></div>
    <div class="panel three"><div><div class="panel-h"><h3>Personal</h3><span class="small muted num">${fmt.money(c.tot[0])}</span></div>${hb(c.per)}</div><div><div class="panel-h"><h3>Tecnología</h3><span class="small muted num">${fmt.money(c.tot[1])}</span></div>${hb(c.tec, 1)}</div><div><div class="panel-h"><h3>Gastos operativos</h3><span class="small muted num">${fmt.money(c.tot[2])}</span></div>${hb(c.op, 1)}</div></div>
    <p class="foot-note">Personal es el sueldo mensual; tecnología, el costo mensual contratado; gastos operativos, lo registrado en ${esc(fmt.month(A.ym(A.today()), true).toLowerCase())} sin contar pagos de tecnología.</p>
    <h2 class="sec">Presupuesto y rentabilidad por proyecto</h2>
    <div class="table-wrap"><table class="t stack proy"><thead><tr><th>Proyecto</th><th class="w-bud">Costo real frente a presupuesto</th><th class="n">Ingresos</th><th class="n">Utilidad</th><th class="n">Margen</th></tr></thead><tbody>${ps.map((p) => { const k = calc.proyConsumo(p), cost = calc.proyCosto(p), m = calc.proyMargen(p), t = k > 1 ? 'red' : k >= 0.85 ? 'orange' : '';
      return `<tr data-go="proyectos-${esc(p.id)}"><td><b><i class="dot" style="--lc:${A.SERV_COLOR[p.servicio] || 'var(--f-gray)'}" title="${esc(p.servicio)}"></i>${esc(p.nombre)}</b><div class="small muted only-d">${esc(A.name.cliente(p.clienteId))} · ${esc(p.servicio)}</div></td>
        <td class="hide-m"><div class="load-h"><span class="num"><b>${fmt.money(cost)}</b> de ${fmt.money(p.presupuestoCosto)}</span><span class="num ${t ? toneCls[t] : 'muted'}">${pct(k)}</span></div>${A.progress(k, t)}</td>
        <td class="n hide-m">${fmt.money(calc.proyContratado(p))}</td><td class="n"><span class="${calc.proyUtilidad(p) < 0 ? 'down' : ''}">${fmt.money(calc.proyUtilidad(p))}</span></td><td class="n hide-m ${mt(m)}">${fmt.pct(m)}</td>
        <td class="sub only-m">Costo ${fmt.money(cost, true)} de ${fmt.money(p.presupuestoCosto, true)} <span class="${t ? toneCls[t] : ''}">(${pct(k)})</span> · margen <span class="${mt(m)}">${fmt.pct(m)}</span></td></tr>`; }).join('')}</tbody></table></div>
    <p class="foot-note">Costo real: horas registradas por costo por hora, más gastos del proyecto. Los proyectos en curso seguirán acumulando costo.</p>`;
  }

  /* ---------- detalle de persona ---------- */
  function detalle(e) {
    const u = calc.utilizacion(e), h = calc.horasAsignadas(e), t = tone(u), as = asgDe(e), eqp = A.data.recursosTec.filter((r) => r.asignadoA === e.id);
    const ts = A.data.tareas.filter((x) => x.responsableId === e.id && x.estado !== 'Hecha').sort((a, b) => (a.limite || '9').localeCompare(b.limite || '9'));
    const est = sum(A.data.tareas.filter((x) => x.responsableId === e.id), (x) => x.est), re = reales(e);
    const estado = u > 1 ? `Saturado: ${fmt.num(h - e.capacidad)} h por encima de su capacidad` : u >= 0.85 ? 'Cerca del límite de su capacidad' : `Con disponibilidad: ${fmt.num(libres(e))} h libres por semana`;
    return `<div class="v-recursos det"><nav class="crumb only-d"><a data-go="recursos" href="#recursos">Recursos</a>${A.icon('chev')}<span>${esc(e.nombre)}</span></nav>
      <header class="dh">${A.avatar(e.nombre, 'lg')}<div class="grow"><h1 class="lt">${esc(e.nombre)}</h1><p class="muted">${esc(e.puesto)} · ${esc(e.especialidad)}</p><div class="skills">${(e.habilidades || []).map((s) => `<span>${esc(s)}</span>`).join('')}</div></div><button class="btn" data-edit>${A.icon('edit')}Editar asignaciones</button></header>
      <section class="hero"><div class="panel hero-main">${rings([{ f: u, color: `var(--f-${t})` }], 128, 14, Math.round(u * 100) + '%')}<div class="grow"><div class="l">Carga semanal</div><div class="big num">${fmt.num(h)} <span>de ${fmt.num(e.capacidad)} h</span></div><p class="small ${toneCls[t]}">${estado}</p></div></div>
        <div class="hero-w"><div class="widget w-teal"><span class="l">${A.icon('clock')}Horas disponibles</span><span class="v">${fmt.hours(libres(e))}</span><span class="d">por semana</span></div>
          <div class="widget w-indigo"><span class="l">${A.icon('check')}Horas utilizadas</span><span class="v">${fmt.hours(re)}</span><span class="d">${est ? 'de ' + fmt.hours(est) + ' estimadas' : 'registradas en tareas'}</span></div>
          <div class="widget w-green"><span class="l">${A.icon('target')}Rendimiento</span><span class="v">${e.rendimiento ? pct(e.rendimiento) : '—'}</span><span class="d">${e.rendimiento ? 'entregas a tiempo' : 'sin historial'}</span></div></div></section>
      <div class="cols c2"><div class="colw"><section class="s1"><h2 class="sec">Proyectos asignados</h2>
        ${as.length ? `<div class="group">${as.map(({ a, p }) => `<div class="row asg" data-go="proyectos-${esc(p.id)}" style="--mc:${pcol(p)}"><span class="grow"><span class="t clip">${esc(p.nombre)}</span><span class="s clip">${esc(A.name.cliente(p.clienteId))} · ${esc(p.estado)}</span>${A.progress(a.horasSemana / Math.max(e.capacidad, h))}</span><span class="v num"><b>${fmt.num(a.horasSemana)} h</b><span class="xs faint"> / sem</span></span>${A.icon('chev', 'chev')}</div>`).join('')}</div>` : `<div class="group">${A.empty('folder', 'Sin proyectos asignados', 'Tiene toda su capacidad libre.')}</div>`}
        </section><section class="s3"><h2 class="sec">Ficha</h2><div class="group">
          <div class="row has-lead"><span class="lead teal">${A.icon('clock')}</span><span class="t">Capacidad</span><span class="v">${fmt.num(e.capacidad)} h por semana</span></div><div class="row has-lead"><span class="lead green">${A.icon('dollar')}</span><span class="t">Costo por hora</span><span class="v">${fmt.money(e.costoHora)}</span></div><div class="row has-lead"><span class="lead purple">${A.icon('card')}</span><span class="t">Sueldo mensual</span><span class="v">${fmt.money(e.sueldoMes)}</span></div>
          <div class="row has-lead"><span class="lead orange">${A.icon('chart')}</span><span class="t">Costo de sus horas registradas</span><span class="v">${fmt.money(re * (e.costoHora || 0))}</span></div>${eqp.map((r) => `<div class="row has-lead"><span class="lead" style="--lc:${tcol(r.tipo)}">${A.icon(TIPO_ICON[r.tipo] || 'box')}</span><span class="t">${esc(r.tipo)}</span><span class="v">${esc(r.nombre)}</span></div>`).join('')}</div></section></div>
      <div class="colw"><section class="s2"><h2 class="sec">Tareas abiertas <span class="small faint">${ts.length}</span></h2>
        ${ts.length ? `<div class="group">${ts.map((x) => { const late = calc.tareaAtrasada(x); return `<div class="row has-lead" data-go="tareas-${esc(x.id)}"><span class="lead soft" style="--lc:${pcol(A.get.proyecto(x.proyectoId))}">${A.icon(late ? 'alert' : 'check')}</span><span class="grow"><span class="t">${esc(x.nombre)}</span><span class="s">${esc(A.name.proyecto(x.proyectoId))}${x.limite ? ` · <span class="${late ? 'down' : ''}">${late ? 'venció ' : 'vence '}${esc(fmt.rel(x.limite))}</span>` : ''}</span></span>${A.pill(x.estado)}${A.icon('chev', 'chev')}</div>`; }).join('')}</div>` : `<div class="group">${A.empty('check', 'Sin tareas abiertas', 'Todo lo asignado está hecho.')}</div>`}</section></div></div></div>`;
  }

  /* ---------- hojas ---------- */
  function editarAsignaciones(e) {
    const ps = activos(), cur = {}; ps.forEach((p) => { cur[p.id] = sum(A.data.asignaciones.filter((a) => a.personaId === e.id && a.proyectoId === p.id), (a) => a.horasSemana); });
    const html = `<div class="v-recursos-asg"><div class="sum"><div class="load-h"><span class="num" data-tot></span><span class="num" data-pct></span></div><div data-bar></div><p class="xs muted" data-msg></p></div>
      <div class="cap">Horas por semana en cada proyecto</div><div class="group">${ps.map((p) => `<div class="frow"><i class="dot" style="--lc:${pcol(p)}"></i><span class="grow"><span class="t clip">${esc(p.nombre)}</span><span class="s clip">${esc(A.name.cliente(p.clienteId))}</span></span><span class="stp"><button type="button" data-d="-2" aria-label="Menos horas">−</button><input type="number" inputmode="numeric" min="0" step="1" name="${esc(p.id)}" value="${cur[p.id] || 0}" aria-label="Horas por semana en ${esc(p.nombre)}"><button type="button" data-d="2" aria-label="Más horas">+</button></span></div>`).join('')}</div>
      <p class="foot-note">Deja en 0 para quitar a ${esc(first(e.nombre))} de un proyecto.</p></div>`;
    A.sheet({ title: first(e.nombre) + ': asignaciones', html, ok: 'Guardar',
      onOpen(el) {
        const upd = () => { let tot = 0; el.querySelectorAll('input').forEach((i) => { tot += Math.max(0, Number(i.value) || 0); }); const u = e.capacidad ? tot / e.capacidad : 0, t = tone(u);
          el.querySelector('[data-tot]').innerHTML = `<b>${fmt.num(tot)}</b> de ${fmt.num(e.capacidad)} h`; const pc = el.querySelector('[data-pct]'); pc.textContent = pct(u); pc.className = 'num ' + toneCls[t];
          el.querySelector('[data-bar]').innerHTML = load(u, Math.max(1.25, u));
          el.querySelector('[data-msg]').textContent = u > 1 ? `Queda ${fmt.num(tot - e.capacidad)} h por encima de su capacidad.` : `Le quedan ${fmt.num(e.capacidad - tot)} h libres por semana.`; };
        el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-d]'); if (!b) return; const i = b.parentNode.querySelector('input'); i.value = Math.max(0, (Number(i.value) || 0) + Number(b.dataset.d)); upd(); });
        el.addEventListener('input', upd); upd();
      },
      onOk(el) {
        const v = A.readForm(el), ids = ps.map((p) => p.id);
        A.data.asignaciones = A.data.asignaciones.filter((a) => !(a.personaId === e.id && ids.includes(a.proyectoId)));
        ids.forEach((id) => { const h = Math.max(0, Math.round(v[id] || 0)); if (h) A.data.asignaciones.push({ personaId: e.id, proyectoId: id, horasSemana: h }); });
        A.commit(`Asignaciones de ${e.nombre} actualizadas: ${fmt.num(calc.horasAsignadas(e))} h por semana`, { tipo: 'nota' }); A.toast(`${first(e.nombre)} queda al ${pct(calc.utilizacion(e))}`);
      } });
  }
  function nuevoColaborador() {
    A.sheet({ title: 'Nuevo colaborador', ok: 'Agregar', html: A.form([{ name: 'nombre', label: 'Nombre', placeholder: 'Nombre y apellido' }, { name: 'puesto', label: 'Puesto', placeholder: 'Desarrollador' }, { name: 'especialidad', label: 'Especialidad', placeholder: 'Web y PWA' }, { name: 'habilidades', label: 'Habilidades', placeholder: 'Separadas por comas' }, '—',
      { name: 'capacidad', label: 'Capacidad (h/sem)', type: 'number', value: 40 }, { name: 'costoHora', label: 'Costo por hora', type: 'money' }, { name: 'sueldoMes', label: 'Sueldo mensual', type: 'money' }]),
      onOk(el) { const v = A.readForm(el); if (!v.nombre) { A.toast('Escribe el nombre'); return false; } if (v.capacidad <= 0) { A.toast('La capacidad debe ser mayor a 0'); return false; }
        const e = { id: A.id('e'), nombre: v.nombre, puesto: v.puesto || 'Colaborador', especialidad: v.especialidad || 'General', habilidades: v.habilidades.split(',').map((s) => s.trim()).filter(Boolean), capacidad: v.capacidad, costoHora: Math.max(0, v.costoHora), sueldoMes: Math.max(0, v.sueldoMes), rendimiento: 0 };
        A.data.equipo.push(e); ui().tab = 'equipo'; A.commit(`${e.nombre} se integró al equipo`, { tipo: 'nota' }); A.toast('Colaborador agregado'); } });
  }
  function recursoSheet(r) {
    const campos = [{ name: 'tipo', label: 'Tipo', type: 'select', options: TIPOS }, { name: 'nombre', label: 'Nombre', placeholder: 'Hosting de aplicaciones' }, { name: 'proveedor', label: 'Proveedor', placeholder: 'Proveedor' }, '—',
      { name: 'costoMes', label: 'Costo mensual', type: 'money' }, { name: 'renovacion', label: 'Renovación', type: 'date' }, { name: 'asignadoA', label: 'Asignado a', type: 'select', options: [['', 'Todo el equipo'], ...A.data.equipo.map((e) => [e.id, e.nombre])] }, { name: 'estado', label: 'Estado', type: 'select', options: ['Activo', 'Por renovar'] }];
    A.sheet({ title: r ? 'Editar recurso' : 'Nuevo recurso', ok: r ? 'Guardar' : 'Agregar', html: `<div class="v-recursos-res">${A.form(campos, r || { tipo: 'Suscripción', estado: 'Activo' })}${r ? '<div class="group"><button class="row" data-del><span class="t">Eliminar recurso</span></button></div>' : ''}</div>`,
      onOpen(el, close) { const d = el.querySelector('[data-del]'); if (d) d.onclick = () => { A.data.recursosTec = A.data.recursosTec.filter((x) => x.id !== r.id); close(); A.commit(`Recurso eliminado: ${r.nombre}`, { tipo: 'nota' }); A.toast('Recurso eliminado'); }; },
      onOk(el) { const v = A.readForm(el); if (!v.nombre) { A.toast('Escribe el nombre del recurso'); return false; } v.costoMes = Math.max(0, v.costoMes);
        if (r) { Object.assign(r, v); A.commit(`Recurso actualizado: ${r.nombre}`, { tipo: 'nota' }); }
        else { A.data.recursosTec.push(Object.assign({ id: A.id('r'), detalle: '' }, v)); ui().tab = 'tecnologia'; A.commit(`Nuevo recurso: ${v.nombre}`, { tipo: 'nota' }); A.toast('Recurso agregado'); } } });
  }

  A.view('recursos', { title: 'Recursos', icon: 'gauge',
    render(root, param) {
      const s = ui(); s.tab = s.tab || 'equipo';
      const e = param && A.get.persona(param);
      if (param && !e) { root.innerHTML = `<div class="v-recursos">${A.empty('person', 'No encontramos a esta persona', 'Puede que ya no forme parte del equipo.')}<p style="text-align:center"><button class="btn" data-go="recursos">Ver recursos</button></p></div>`; return; }
      if (e) root.innerHTML = detalle(e);
      else root.innerHTML = `<div class="v-recursos"><h1 class="lt">Recursos</h1><p class="lt-sub">${esc(hallazgo())}</p>${hero()}
        <div class="tools">${A.seg('tab', [['equipo', 'Equipo'], ['tecnologia', 'Tecnología'], ['costos', 'Costos']], s.tab)}<span class="grow"></span>${s.tab === 'costos' ? '' : `<button class="btn only-d" data-new>${A.icon('plus')}${s.tab === 'tecnologia' ? 'Nuevo recurso' : 'Nuevo colaborador'}</button>`}</div>
        ${s.tab === 'tecnologia' ? tabTec() : s.tab === 'costos' ? tabCostos() : tabEquipo()}</div>`;
      root.firstElementChild.onclick = (ev) => {
        const q = (sel) => ev.target.closest(sel); let b;
        if ((b = q('[data-seg="tab"] button')) || (b = q('[data-tab]'))) { s.tab = b.dataset.v || b.dataset.tab; A.render(); }
        else if ((b = q('th[data-sort]'))) { const k = b.dataset.sort; if (s.sort === k || (!s.sort && k === 'carga')) s.dir = -(s.dir || -1); else { s.sort = k; s.dir = k === 'nombre' ? 1 : -1; } A.render(); }
        else if (q('[data-new]')) A.views.recursos.add();
        else if (q('[data-edit]') && e) editarAsignaciones(e);
        else if ((b = q('[data-res]'))) { const r = A.data.recursosTec.find((x) => x.id === b.dataset.res); if (r) recursoSheet(r); }
      };
    },
    add() { if (ui().tab === 'tecnologia' && !A.route().param) recursoSheet(); else nuevoColaborador(); },
  });
})();
