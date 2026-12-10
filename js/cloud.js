/* AM OS — nube opcional (Supabase): inicio de sesión, datos sincronizados entre equipos y carga de lotes diarios.
   Solo se activa si js/config.js trae URL y clave. Sin eso, la app arranca igual que siempre. */
(function () {
  const C = window.AM_CONFIG || {}, T = 'am_docs';
  const standalone = !window.claude && window.top === window && location.protocol === 'https:';
  if (standalone && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!C.supabaseUrl || !C.supabaseKey) return;

  let sb = null, uid = null;
  const lib = () => new Promise((ok, no) => { if (window.supabase) return ok(); const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const must = (r) => { if (r.error) throw r.error; return r.data; };

  A.cloud = {
    async list(col) { return must(await sb.from(T).select('id,data').eq('coleccion', col)).map((r) => Object.assign({}, r.data, { id: r.id })); },
    async get(col, id) { const d = must(await sb.from(T).select('data').eq('coleccion', col).eq('id', id).maybeSingle()); return d ? d.data : null; },
    async set(col, id, data) { must(await sb.from(T).upsert({ owner: uid, coleccion: col, id, data, updated_at: new Date().toISOString() }, { onConflict: 'owner,coleccion,id' })); },
    async addMissing(col, rows) { if (rows.length) must(await sb.from(T).upsert(rows.map((r) => ({ owner: uid, coleccion: col, id: r.id, data: r.data })), { onConflict: 'owner,coleccion,id', ignoreDuplicates: true })); },
    async del(col, id) { must(await sb.from(T).delete().eq('coleccion', col).eq('id', id)); },
    watch(col, fn) {
      try { sb.channel('am-' + col).on('postgres_changes', { event: '*', schema: 'public', table: T, filter: 'coleccion=eq.' + col }, () => fn()).subscribe(); } catch (e) {}
      document.addEventListener('visibilitychange', () => { if (!document.hidden) fn(); });
    },
    async signOut() { await sb.auth.signOut(); location.reload(); },
  };

  /* ---------- pantalla de acceso ---------- */
  function gate(msg) {
    document.getElementById('app').style.display = 'none'; const tabs = document.getElementById('tabs'); if (tabs) tabs.style.display = 'none';
    let g = document.getElementById('gate'); if (!g) { g = document.createElement('div'); g.id = 'gate'; document.body.appendChild(g); }
    g.innerHTML = `<form class="gate-c" autocomplete="on"><span class="gate-logo">${A.logo}</span><h1>AM OS</h1><p>Entra con tu cuenta para ver tus datos.</p>
      <div class="group"><div class="frow"><label for="g-e">Correo</label><input id="g-e" name="email" type="email" autocomplete="username" required></div><div class="frow"><label for="g-p">Contraseña</label><input id="g-p" name="password" type="password" autocomplete="current-password" required></div></div>
      <p class="gate-err" role="alert">${A.esc(msg || '')}</p><button class="btn gate-b" type="submit">Entrar</button></form>`;
    g.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, b = f.querySelector('.gate-b'), err = f.querySelector('.gate-err');
      b.disabled = true; b.textContent = 'Entrando…'; err.textContent = '';
      const r = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
      if (r.error) { b.disabled = false; b.textContent = 'Entrar'; err.textContent = 'Correo o contraseña incorrectos.'; return; }
      enter(r.data.session);
    });
  }

  /* ---------- arranque con sesión ---------- */
  let entered = false, pushT = null, pulling = false;
  async function enter(session) {
    if (entered) return; entered = true; uid = session.user.id;
    const g = document.getElementById('gate'); if (g) g.remove();
    document.getElementById('app').style.display = ''; const tabs = document.getElementById('tabs'); if (tabs) tabs.style.display = '';
    A.start();
    // estado general (clientes, proyectos, tareas…): se baja al entrar y se sube con cada cambio; gana el último cambio.
    const persist = A.persist;
    A.persist = () => { persist(); if (pulling) return; clearTimeout(pushT); pushT = setTimeout(() => A.cloud.set('estado', 'main', { v: window.AIDEN_SEED_VERSION, data: A.data }).catch(() => A.toast('Sin conexión: el cambio se guardó solo en este equipo.')), 900); };
    const pull = async () => { try { const d = await A.cloud.get('estado', 'main'); if (d && d.data && JSON.stringify(d.data) !== JSON.stringify(A.data)) { pulling = true; A.data = d.data; persist(); pulling = false; if (!document.querySelector('.scrim')) A.render(); } } catch (e) {} };
    await pull(); A.cloud.watch('estado', pull);
    lotes();
  }
  // lotes diarios: archivos lotes/AAAA-MM-DD.json listados en lotes/index.json; se agregan solo los prospectos que aún no existen.
  async function lotes() {
    try {
      const idx = await (await fetch('lotes/index.json', { cache: 'no-store' })).json();
      let done = []; try { done = JSON.parse(localStorage.getItem('am-os-lotes') || '[]'); } catch (e) {}
      for (const f of idx) {
        if (done.includes(f)) continue;
        const rows = await (await fetch('lotes/' + f, { cache: 'no-store' })).json();
        await A.cloud.addMissing('prospectos', rows.map((p) => { const d = Object.assign({}, p); delete d.id; return { id: p.id, data: d }; }));
        done.push(f);
      }
      try { localStorage.setItem('am-os-lotes', JSON.stringify(done.slice(-120))); } catch (e) {}
      if (A.prospectos && A.prospectos.reload) A.prospectos.reload();
    } catch (e) {}
  }

  A.boot = async function () {
    try { await lib(); sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey); }
    catch (e) { document.body.insertAdjacentHTML('beforeend', '<div id="gate"><div class="gate-c"><h1>AM OS</h1><p>No hay conexión para iniciar. Revisa tu internet y vuelve a abrir la app.</p></div></div>'); document.getElementById('app').style.display = 'none'; return; }
    const { data } = await sb.auth.getSession();
    if (data && data.session) enter(data.session); else gate();
  };
})();
