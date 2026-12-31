/* Piezas comunes de las invitaciones: apertura, música, cuenta regresiva y confirmación.
   Cada página define window.INV antes de cargar este archivo.
   Personalizar por invitado: ?para=Familia%20Ruiz&pases=4  Teléfono que recibe: &tel=523312345678 */
{
const I = window.INV, $ = (s) => document.querySelector(s), R = document.documentElement;
const q = new URLSearchParams(location.search);
const para = (q.get('para') || '').slice(0, 60);
const pases = Math.min(12, Math.max(1, parseInt(q.get('pases'), 10) || 4));
const tel = (q.get('tel') || '').replace(/\D/g, '');

/* Invitado */
if (para) { $('#para').textContent = para; $('#nombre').value = para; }
$('#pases').textContent = pases === 1 ? '1 lugar reservado' : pases + ' lugares reservados';

/* Cuenta regresiva */
const fin = Date.parse(I.inicio), caja = $('#cuenta');
const tic = () => {
  let s = Math.floor((fin - Date.now()) / 1000);
  if (s <= 0) { caja.textContent = 'Llegó el día'; return; }
  const v = [[Math.floor(s / 86400), 'días'], [Math.floor(s / 3600) % 24, 'horas'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'seg']];
  caja.innerHTML = v.map(([n, t]) => `<span><b>${n}</b>${t}</span>`).join('');
  setTimeout(tic, 1000);
};
tic();

/* Calendario */
const z = (t) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, '');
$('#agenda').href = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: I.titulo, dates: z(I.inicio) + '/' + z(I.fin), location: I.lugar });

/* Confirmación: arma el mensaje y abre WhatsApp */
let n = Math.min(2, pases);
const pinta = () => {
  const va = $('#si').checked, nom = $('#nombre').value.trim(), pide = $('#cancion') ? $('#cancion').value.trim() : '';
  $('#num').textContent = n; $('#menos').disabled = n <= 1; $('#mas').disabled = n >= pases;
  $('#cuantos').hidden = !va;
  const m = va ? `Hola, confirmo mi asistencia a ${I.evento}. ${nom ? 'Soy ' + nom + '. ' : ''}${n === 1 ? 'Va 1 persona.' : 'Vamos ' + n + ' personas.'}${pide ? ' Quiero bailar: ' + pide + '.' : ''}`
    : `Hola${nom ? ', soy ' + nom : ''}. ${I.negar}`;
  $('#previa').textContent = m;
  $('#enviar').href = 'https://wa.me/' + tel + '?text=' + encodeURIComponent(m);
};
$('#menos').onclick = () => { n--; pinta(); };
$('#mas').onclick = () => { n++; pinta(); };
document.querySelectorAll('#confirma input').forEach((e) => e.addEventListener('input', pinta));
$('#confirma').addEventListener('submit', (e) => e.preventDefault());
pinta();

/* Música: melodía original hecho con el navegador, sin archivos ni derechos de terceros */
const K = I.compas || 3; // tiempos por compás
let ac, sonando = false, reloj, paso = 0, prox = 0;
const nota = (m, t, vol, dur) => {
  const f = 440 * 2 ** ((m - 69) / 12);
  I.timbre.forEach(([k, a]) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = I.onda || 'sine'; o.frequency.value = f * k;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur / Math.sqrt(k));
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  });
};
const cola = () => {
  while (prox < ac.currentTime + .4) {
    const c = Math.floor(paso / K) % I.acordes.length, b = paso % K, a = I.acordes[c];
    nota(b ? a[b] : a[0], prox, b ? .035 : .06, 1.4);
    if (b) nota(a[3], prox, .025, 1.2);
    const mel = I.melodia[paso % I.melodia.length];
    if (mel) nota(mel, prox, .09, 2);
    paso++; prox += I.pulso;
  }
};
const musica = async (on) => {
  try {
    if (on) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); await ac.resume(); prox = ac.currentTime + .1; clearInterval(reloj); reloj = setInterval(cola, 120); }
    else { clearInterval(reloj); if (ac) await ac.suspend(); }
    sonando = on;
  } catch (e) { sonando = false; }
  const b = $('#musica'); b.setAttribute('aria-pressed', sonando); b.querySelector('span').textContent = sonando ? 'Pausar música' : 'Poner música';
};
$('#musica').onclick = () => musica(!sonando);
document.addEventListener('visibilitychange', () => { if (document.hidden && sonando) musica(false); });

/* Apertura: corre el video del render y al final deja la imagen fija en alta */
$('#abrir').onclick = () => {
  const v = $('#escena video'), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let hecho = false;
  const fin = () => { if (hecho) return; hecho = true; R.classList.remove('cerrada'); R.classList.add('lista'); $('#abrir').remove(); $('#titulo').focus({ preventScroll: true }); };
  R.classList.add('abierta'); musica(true);
  if (quieto) return fin();
  v.addEventListener('ended', fin); setTimeout(fin, 4500);
  v.play().catch(fin);
};
}
