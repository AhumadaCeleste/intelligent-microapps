{
const S = window.SITE || {};
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = (n, m='USD') => (m === 'ARS' ? '$ ' : 'US$ ') + Math.round(n).toLocaleString('es-AR');
const icons = {
  doc:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>',
  cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.5 11h11L21 7H6"/>',
  box:'<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
  chat:'<path d="M4 5h16v11H9l-5 4z"/>',
  people:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.5c3 0 5.5 1.5 5.5 4.5"/>',
  cap:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
  chart:'<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-3"/>',
  bell:'<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  shield:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',
  sheet:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 4v16"/>',
  spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>'
};
const ico = k => `<span class="ico"><svg viewBox="0 0 24 24">${icons[k]}</svg></span>`;

/* menú */
$('menu').addEventListener('click', () => {
  const o = $('links').classList.toggle('open');
  $('menu').setAttribute('aria-expanded', o);
});
$('links').addEventListener('click', e => { if (e.target.tagName === 'A') $('links').classList.remove('open'); });

/* video */
(function video() {
  const v = (S.video || '').trim(), box = $('videobox');
  const enClaudeV = /claude|anthropic/i.test(location.hostname);
  const poster = S.videoPortada ? ` poster="${esc(S.videoPortada)}"` : '';
  const yt = v.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  if (!v) { box.innerHTML = `<div class="vph"><div class="play">▶</div><h3>Celeste te cuenta qué son las microapps</h3><p>Video de presentación · próximamente</p></div>`; return; }
  box.classList.add('vertical');
  if (yt && !enClaudeV) { box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?playsinline=1&rel=0" title="Celeste Ahumada explica qué son las microapps" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`; return; }
  // El video arranca sin sonido al llegar a él. "Activar sonido" carga la versión con sonido de YouTube ahí mismo;
  // dentro del visor de Claude, que no permite videos incrustados, abre YouTube.
  box.innerHTML = `<video src="${esc(v)}" muted loop playsinline preload="metadata"${poster} aria-label="Celeste Ahumada explica qué son las microapps"></video>` +
    (S.videoYouTube ? (enClaudeV ? `<a class="vsonido" href="${esc(S.videoYouTube)}" target="_blank" rel="noopener">🔊 Escuchar con sonido</a>` : `<button type="button" class="vsonido">🔊 Activar sonido</button>`) : '');
  const el = box.querySelector('video'), btn = box.querySelector('button.vsonido');
  const ytS = (S.videoYouTube || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  if (btn && ytS) btn.addEventListener('click', () => { box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${ytS[1]}?autoplay=1&playsinline=1&rel=0" title="Celeste Ahumada explica qué son las microapps" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`; });
  if (el && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const p = el.play(); if (p && p.catch) p.catch(() => {}); } else el.pause(); }), {threshold: .5}).observe(el);
  }
})();

/* módulos de una plataforma */

/* ---------- MIS APPS ---------- */
const IMG = {miplata:'mi-plata/icon-192.png', plandual:'assets/apps/plan-dual.png', panelim:'assets/apps/panel-im.png', red:'assets/apps/red-inclusion.png', gestion:'assets/apps/dgetyfp.png', flip:'assets/apps/flip-propup.png', cualitar:'assets/apps/cualitar.png'};
const enClaude = /claude|anthropic/i.test(location.hostname);
const esWeb = u => /^https?:/.test(u || '');
const appUrl = a => !a.u ? '' : esWeb(a.u) ? a.u : (enClaude && (S.appsClaude || {})[a.k]) || a.u;
const demoUrl = a => a.d ? (enClaude && (S.appsClaude || {})[a.k]) || a.d : '';
const apps = [
  // regalo: app gratuita y de uso real, abierta a cualquiera (no es una demo)
  {k:'miplata', regalo:true, u:'mi-plata/', t:'Mi plata', w:'App gratuita · presupuesto personal', p:'Un obsequio para quien la necesite: una app para ordenar la plata del mes, pensada para quienes se van a vivir solos. Es para usar de verdad, con tus propios números.', l:['Cuánto podés gastar por día, con los gastos fijos y el ahorro ya apartados', '“¿Puedo comprarlo?”: te dice si te alcanza, al contado o en cuotas', 'Lista para la mudanza y guía para empezar a invertir'], b:['Gratis', 'Sin registro', 'Tus datos quedan en tu navegador']},
  {k:'cualitar', u:'demos/cualitar/index.html', t:'Gestión para consultoras', w:'Propuesta de ejemplo · consultoría de empresas', l:['Clientes y proyectos con su avance', 'Tareas del equipo y agenda', 'Registro de mejora continua'], b:['Propuesta', 'Datos de muestra']},
  {k:'flip', u:'demos/flip-propup/index.html', t:'Flip PropUp', w:'Inversión inmobiliaria · uso privado', l:['Robot que revisa avisos todos los días', 'Historial de precios de cada propiedad', 'Resumen diario por mail'], b:['Automatización']},
  {k:'plandual', u:'https://plandual.github.io/plandual/', d:'demos/plan-dual/index.html', dt:'Probar certificados y tablero', t:'Plan Dual', w:'Plataforma · educación y empresas', l:['Adhesión de escuelas y relevamiento con tablero', 'Confirmación de asistencia y acreditación a jornadas', 'Certificados que se validan con DNI y apellido', 'Muro de experiencias y panel de administración'], b:['Plataforma', 'Panel con acceso']},
  {k:'panelim', u:'https://ingenieriametalurgicautn.github.io/ingenieriametalurgica.utn/', d:'demos/panel-im/index.html', dt:'Probar el panel de aspirantes', t:'Ingeniería Metalúrgica · Panel IM', w:'Universidad · ingreso a una carrera', l:['Web de preinscripción con trivia interactiva', 'Panel de aspirantes con tablero', 'Seguimiento de consultante a estudiante'], b:['Plataforma', 'Panel con acceso']},
  {k:'red', u:'demos/red-inclusion/index.html', t:'Red Inclusión', w:'Educación · equipo de inclusión', l:['Sondeos de estilos de aprendizaje', 'Comunidad de inquietudes y soluciones', 'Novedades con moderación, funciona sin conexión'], b:['Sin conexión']},
  {k:'gestion', u:'demos/gestion/index.html', t:'Gestión de equipo', w:'Organización pública · equipo de trabajo', l:['Agenda compartida y tablero de tareas', 'Actas de las reuniones semanales', 'Archivos y equipo en un mismo lugar'], b:['Sistema interno', 'Acceso solo del equipo']}
];
$('appgrid').innerHTML = apps.map(a => `<div class="tile${a.regalo ? ' regalo' : ''}"><div class="apphead">${IMG[a.k] ? `<img src="${IMG[a.k]}" alt="Ícono de ${a.t}" width="64" height="64">` : `<span class="gen"><svg viewBox="0 0 24 24">${icons.box}</svg></span>`}<div><h3>${a.t}</h3><span class="who">${a.w}</span></div></div>
  <div class="badges">${a.b.map(x => `<span class="badge">${x}</span>`).join('')}</div>${a.p ? `<p>${a.p}</p>` : ''}<ul>${a.l.map(x => `<li>${x}</li>`).join('')}</ul>
  ${a.regalo ? '' : '<p class="adapt">Se adapta a los requerimientos de cada cliente.</p>'}
  <div class="appbtns">${appUrl(a) ? `<a class="btn sm" href="${appUrl(a)}" target="_blank" rel="noopener">${a.regalo ? 'Usarla gratis' : 'Entrar a la app'}</a>` : `<a class="btn ghost sm" href="#contacto">Pedir una demostración</a>`}${demoUrl(a) ? `<a class="btn ghost sm" href="${demoUrl(a)}" target="_blank" rel="noopener">${a.dt}</a>` : ''}</div></div>`).join('');

/* ---------- DIAGNÓSTICO ---------- */
const quiz = [
  ['¿Dónde se pierde más tiempo en tu empresa?', [['Cargando datos y armando reportes', 'tablero'], ['Respondiendo siempre las mismas consultas', 'asistente'], ['Controlando stock o pedidos', 'stock'], ['Persiguiendo pagos y vencimientos', 'vencimientos']]],
  ['¿Con qué trabajan hoy?', [['Planillas de Excel o Google Sheets', 'tablero'], ['WhatsApp e Instagram', 'asistente'], ['Papel o cuaderno', 'stock'], ['Mail y calendario', 'vencimientos']]],
  ['¿Qué te preocupa más?', [['No saber a tiempo cómo vamos', 'tablero'], ['Perder clientes por demora en responder', 'asistente'], ['Quedarnos sin mercadería', 'stock'], ['Que se pase una fecha importante', 'vencimientos']]],
  ['¿Tenés gente que hace seguimiento de interesados o clientes?', [['Sí, y se nos escapan', 'panelim'], ['Sí, pero lo llevan de memoria', 'panelim'], ['No, no hacemos seguimiento', 'asistente'], ['No aplica a mi negocio', 'tablero']]]
];
const recs = {
  tablero:['Un tablero de indicadores', 'Conecta tus planillas y te muestra ventas, costos y metas al día, con alertas cuando algo se desvía.'],
  asistente:['Un asistente de consultas', 'Responde las preguntas frecuentes al instante y deriva a una persona solo lo que hace falta.'],
  stock:['Un control de stock y pedidos', 'Registra entradas y salidas desde el celular y avisa antes de que falte mercadería.'],
  vencimientos:['Una agenda de vencimientos y cobros', 'Avisa antes de cada pago y prepara los reclamos de facturas vencidas.'],
  panelim:['Un seguimiento de interesados', 'Registra cada consulta, muestra en qué etapa está cada persona y sugiere cuándo volver a contactarla.']
};
let qi = 0, score = {};
function drawQuiz(){
  if (qi < quiz.length) {
    const [q, ops] = quiz[qi];
    $('quiz').innerHTML = `<div class="qprog"><i style="width:${qi / quiz.length * 100}%"></i></div><small class="muted">Pregunta ${qi + 1} de ${quiz.length}</small><h3>${q}</h3>
      <div class="qopts">${ops.map(([t, k]) => `<button data-k="${k}">${t}</button>`).join('')}</div>`;
  } else {
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0][0];
    $('quiz').innerHTML = `<div class="qprog"><i style="width:100%"></i></div><div class="qres"><small class="muted">Te recomiendo empezar por</small><h3>${recs[best][0]}</h3><p>${recs[best][1]}</p>
      <div class="ctas" style="margin:16px 0 0"><a class="btn ghost sm" href="#contacto">Pedir relevamiento</a><button class="mini" id="q-re">Volver a empezar</button></div></div>`;
  }
}
$('quiz').addEventListener('click', e => {
  const k = e.target.dataset.k, d = e.target.dataset.demo;
  if (k) { score[k] = (score[k] || 0) + 1; qi++; drawQuiz(); }
  if (e.target.id === 'q-re') { qi = 0; score = {}; drawQuiz(); }
});
drawQuiz();

/* ---------- SOLUCIONES ---------- */
const sols = [
  ['Administración', 'bell', 'Agenda de vencimientos', 'Carga pagos y vencimientos en el calendario y avisa antes.'],
  ['Administración', 'doc', 'Reclamo de facturas', 'Detecta facturas vencidas y prepara el mail de reclamo.'],
  ['Administración', 'sheet', 'Carga automática de comprobantes', 'Lee facturas recibidas por mail y las pasa a la planilla.'],
  ['Ventas', 'chart', 'Tablero de ventas', 'Junta datos de planillas y arma el seguimiento semanal.'],
  ['Ventas', 'cart', 'Cotizador rápido', 'Arma presupuestos con tu lista de precios en minutos.'],
  ['Ventas', 'people', 'Seguimiento de clientes potenciales', 'Ordena cada interesado y recuerda cuándo volver a llamar.'],
  ['Operaciones', 'box', 'Control de stock', 'Entradas, salidas y aviso de reposición desde el celular.'],
  ['Operaciones', 'doc', 'Órdenes de trabajo', 'Registra pedidos internos, responsables y estado.'],
  ['Operaciones', 'spark', 'Checklist de calidad', 'Controles diarios con foto y registro de desvíos.'],
  ['Atención al cliente', 'chat', 'Asistente de consultas', 'Responde las primeras consultas por WhatsApp o mail.'],
  ['Atención al cliente', 'bell', 'Turnos y recordatorios', 'Reserva de turnos con aviso automático al cliente.'],
  ['Atención al cliente', 'doc', 'Reclamos y sugerencias', 'Un canal ordenado con seguimiento hasta la respuesta.'],
  ['Personas', 'people', 'Presentismo y licencias', 'Registro simple de asistencia, permisos y vacaciones.'],
  ['Personas', 'cap', 'Inducción de personal nuevo', 'Recorrido guiado con materiales y checklist del primer mes.'],
  ['Marketing', 'chat', 'Encuestas a clientes', 'Preguntas cortas después de cada compra, con resultados al instante.'],
  ['Marketing', 'spark', 'Juegos y sorteos para promociones', 'Dinámicas para ferias, vidrieras y redes que suman contactos.'],
  ['Marketing', 'cart', 'Seguimiento de pedidos online', 'Del mensaje del cliente al pedido entregado, con tablero de avance.']
];
const areas = ['Todas', ...new Set(sols.map(s => s[0]))];
let area = 'Todas';
function drawSols(){
  $('areas').innerHTML = areas.map(a => `<button aria-pressed="${a === area}" data-a="${a}">${a}</button>`).join('');
  $('sols').innerHTML = sols.filter(s => area === 'Todas' || s[0] === area).map(([a, i, t, d]) => `<div class="tile">${ico(i)}<small class="muted">${a}</small><h3>${t}</h3><p>${d}</p></div>`).join('');
}
$('areas').addEventListener('click', e => { if (e.target.dataset.a) { area = e.target.dataset.a; drawSols(); } });
drawSols();

/* ---------- PROCESO ---------- */
const steps = [
  ['Entrevista', 'Primer encuentro', 'Charlamos para conocer tu proceso, quiénes participan y dónde se pierde tiempo.'],
  ['Información', 'Antes de empezar', 'Me compartís la información que hace falta: logos, documentos, planillas y ejemplos reales.'],
  ['Microapp de prueba', 'En pocos días', 'Recibís la microapp funcionando para probarla con tu equipo.'],
  ['Ajustes y módulos', 'Después', 'Hacemos las modificaciones que surjan y sumamos módulos nuevos cuando los necesites.']
];
$('steps').innerHTML = steps.map(([t, w, d]) => `<li><span class="when">${w}</span><h3>${t}</h3><p>${d}</p></li>`).join('');

/* ---------- CALCULADORA ---------- */
function calc(){
  const h = +$('c-h').value, p = +$('c-p').value, c = +$('c-c').value || 0, d = +$('c-d').value, a = +$('c-a').value / 100, m = $('c-m').value;
  $('o-h').textContent = h + ' h'; $('o-p').textContent = p; $('o-d').textContent = d; $('o-a').textContent = Math.round(a * 100) + '%';
  const horas = h * p * d, costo = horas * c, ahorro = costo * a, hl = horas * a;
  $('result').innerHTML = `<small class="muted">Ahorro estimado por mes</small><div class="big">${money(ahorro, m)}</div>
    <p style="margin-top:10px">Son <b>${Math.round(hl)} horas</b> al mes que tu equipo puede dedicar a otra cosa, y <b>${money(ahorro * 12, m)}</b> al año.</p>
    <div class="bar"><span>Costo actual</span><i style="width:100%"></i></div>
    <div class="bar m"><span>Lo que se ahorra</span><i style="width:${Math.max(2, a * 100)}%"></i></div>
    <p class="note">Cálculo: horas por día × personas × días hábiles × costo por hora × parte automatizable. Es una estimación para empezar a conversar.</p>
    <a class="btn sm" href="#contacto">Quiero analizar mi caso</a>`;
}
['c-h', 'c-p', 'c-c', 'c-d', 'c-a', 'c-m'].forEach(i => $(i).addEventListener('input', calc));
calc();

/* ---------- CONFIANZA Y FAQ ---------- */
const trust = [
  ['sheet', 'En tus herramientas', 'Siempre que se puede, la información queda en planillas y cuentas que tu empresa ya controla.'],
  ['lock', 'Accesos con clave', 'Los paneles internos se protegen con usuario y clave, y cada persona ve lo que necesita.'],
  ['shield', 'Solo lo necesario', 'Cada microapp pide los datos justos para su tarea, nada más.'],
  ['spark', 'Demos sin datos reales', 'Todo lo que probás en este sitio usa nombres y cifras inventadas.']
];
$('trust').innerHTML = trust.map(([i, t, d]) => `<div class="tile">${ico(i)}<h3>${t}</h3><p>${d}</p></div>`).join('');
const faq = [
  ['¿Las apps se pueden adaptar a mi empresa?', 'Sí. Cada app que ves acá es un punto de partida: se adecua a los requerimientos de cada cliente, con su logo, sus colores, sus campos, sus pasos de trabajo y las herramientas que ya usa.'],
  ['¿Microapp o plataforma?', 'Depende de lo que necesites. Una microapp resuelve una tarea puntual. Si hay varias tareas relacionadas, como inscribir, validar, comunicar y medir, se arman como módulos de una misma plataforma que comparte los datos.'],
  ['¿Cuánto tarda en estar funcionando?', 'Pocos días. Después de una entrevista para conocer tu proceso y con la información que hace falta, recibís la microapp de prueba. Un sistema a medida tradicional puede llevar meses o incluso años.'],
  ['¿Cuánto cuesta?', 'Depende de la tarea. Se presupuesta después del relevamiento, con el ahorro estimado al lado para que puedas comparar.'],
  ['¿Tengo que cambiar los sistemas que uso?', 'No. Las microapps se conectan con lo que ya tenés, como planillas, mail, formularios o WhatsApp, y cubren lo que hoy se hace a mano.'],
  ['¿Mi equipo necesita saber de tecnología?', 'No. Cada microapp se diseña con las personas que la van a usar, para que sea simple desde el primer día.'],
  ['¿Dónde entra la inteligencia artificial?', 'Donde suma: responder consultas, resumir textos, clasificar información o leer documentos. Si una tarea se resuelve mejor sin IA, se hace sin IA.'],
  ['¿Sirve si ya trabajo con Excel o Google Sheets?', 'Sí, y es un muy buen punto de partida: muchas microapps nacen de una planilla que ya existe.']
];
$('faq').innerHTML = faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');

/* ---------- CONTACTO ---------- */
const info = [];
if (S.email) info.push(`<span>Mail: <a href="mailto:${esc(S.email)}">${esc(S.email)}</a></span>`);
const waTxt = n => { const m = String(n).match(/^549(\d{3})(\d{3})(\d{4})$/); return m ? `+54 9 ${m[1]} ${m[2]}-${m[3]}` : '+' + n; };
const waUrl = t => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(t)}`;
if (S.whatsapp) {
  info.push(`<span>WhatsApp: <a href="${waUrl('Hola Celeste, vi tu sitio de Intelligent Microapps y quiero hacerte una consulta.')}" target="_blank" rel="noopener">${esc(waTxt(S.whatsapp))}</a></span>`);
  const waF = document.querySelector('.wa-float'); if (waF) waF.href = waUrl('Hola Celeste, vi tu sitio de Intelligent Microapps y quiero hacerte una consulta.');
}
if (S.linkedin) info.push(`<span><a href="${esc(S.linkedin)}">LinkedIn</a></span>`);
if (S.instagram) info.push(`<span>Instagram: <a href="https://instagram.com/${esc(S.instagram)}">@${esc(S.instagram)}</a></span>`);
$('contactinfo').innerHTML = info.join('') || '<span class="pending">Datos de contacto a completar.</span>';
const msg = () => `Hola Celeste, soy ${$('f-n').value.trim()}${$('f-e').value.trim() ? ' de ' + $('f-e').value.trim() : ''} (rubro: ${$('f-r').value}). Me gustaría automatizar esta tarea: ${$('f-t').value.trim()}`;
const ok = () => { const v = $('f-n').value.trim() && $('f-t').value.trim(); if (!v) $('formmsg').textContent = 'Completá tu nombre y la tarea, así te puedo responder.'; return v; };
$('formbtns').innerHTML = (S.whatsapp ? '<button type="button" class="btn" id="b-wa">Enviar por WhatsApp</button>' : '')
  + (S.email ? '<button type="button" class="btn ghost" id="b-ml">Enviar por mail</button>' : '')
  + '<button type="button" class="btn ghost" id="b-cp">Copiar mensaje</button>';
const go = url => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };
$('b-wa')?.addEventListener('click', () => { if (ok()) { guardarContacto('whatsapp'); go(`https://wa.me/${S.whatsapp}?text=${encodeURIComponent(msg())}`); $('formmsg').textContent = 'Se abrió WhatsApp con tu mensaje listo para enviar.'; } });
$('b-ml')?.addEventListener('click', () => { if (ok()) { guardarContacto('mail'); go(`mailto:${S.email}?subject=${encodeURIComponent('Consulta por microapps')}&body=${encodeURIComponent(msg())}`); $('formmsg').textContent = 'Se abrió tu programa de mail con el mensaje listo.'; } });
$('b-cp').addEventListener('click', async () => {
  if (!ok()) return;
  guardarContacto('copiar');
  try { await navigator.clipboard.writeText(msg()); $('formmsg').textContent = 'Mensaje copiado. Pegalo en el canal que prefieras.'; }
  catch { $('formmsg').textContent = msg(); }
});
$('form').addEventListener('submit', e => e.preventDefault());


/* ---------- COMPARTIR, INSTALAR Y REGISTRO ANÓNIMO DE VISITAS ---------- */
(function () {
  const enClaudeX = /claude|anthropic/i.test(location.hostname);
  const URL_SITIO = location.href.split('#')[0].split('?')[0];
  const aviso = t => { const el = $('toast-im'); if (!el) return; el.textContent = t; el.classList.add('ver'); clearTimeout(aviso.t); aviso.t = setTimeout(() => el.classList.remove('ver'), 2600); };

  // Registro anónimo: sin cookies, sin datos personales. Una visita = una pestaña abierta.
  const R = (S.registro || '').trim();
  const propia = (() => { try { return localStorage.getItem('im_admin') === '1'; } catch (e) { return false; } })();
  let visita = '';
  try { visita = sessionStorage.getItem('im_visita') || Math.random().toString(36).slice(2, 10); sessionStorage.setItem('im_visita', visita); } catch (e) { visita = Math.random().toString(36).slice(2, 10); }
  const dispositivo = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'celular' : 'computadora';
  const origen = (() => {
    const q = new URLSearchParams(location.search).get('utm_source') || new URLSearchParams(location.search).get('de');
    if (q) return q.slice(0, 40);
    try { const h = document.referrer ? new URL(document.referrer).hostname : ''; return !h ? 'directo' : h === location.hostname ? 'el mismo sitio' : h.replace(/^www\./, '').replace(/^(l|lm|m)\./, ''); } catch (e) { return 'directo'; }
  })();
  window.imRegistrar = function (evento, detalle) {
    if (!R || enClaudeX || propia) return;
    const body = JSON.stringify({ visita, evento, detalle: detalle || '', pagina: location.pathname.split('/').pop() || 'inicio', origen, dispositivo });
    try { fetch(R, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body }); } catch (e) {}
  };
  window.guardarContacto = function (via) {
    if (!R || enClaudeX) return;
    const v = id => ($(id) && $(id).value || '').trim();
    const body = JSON.stringify({ evento: 'contacto', nombre: v('f-n'), empresa: v('f-e'), rubro: v('f-r'), tarea: v('f-t'), contacto: v('f-c'), web: v('f-web') });
    try { fetch(R, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body }); } catch (e) {}
    imRegistrar('formulario', via);
  };
  imRegistrar('visita', '');
  document.addEventListener('click', e => {
    const a = e.target.closest('a,button'); if (!a) return;
    if (a.matches('.wa-float') || /wa\.me/.test(a.getAttribute('href') || '')) return imRegistrar('whatsapp', a.matches('.wa-float') ? 'botón flotante' : 'contacto');
    const tile = a.closest('#appgrid .tile');
    if (tile && a.matches('.appbtns a')) return imRegistrar('app', (tile.querySelector('h3') || {}).textContent + ' · ' + a.textContent.trim());
    if (a.matches('.vsonido')) return imRegistrar('video', 'sonido');
  });
  if (window.IntersectionObserver) {
    const vistas = new Set();
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting && !vistas.has(x.target.id)) { vistas.add(x.target.id); imRegistrar('sección', x.target.id); } }), { threshold: .4 });
    ['video', 'proceso', 'apps', 'ahorro', 'contacto'].forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
  }

  // Compartir
  document.querySelectorAll('[data-share]').forEach(b => b.addEventListener('click', async () => {
    const datos = { title: 'Intelligent Microapps · Celeste Ahumada', text: 'Mirá estas microapps a medida para comercios y empresas, se pueden probar:', url: URL_SITIO };
    imRegistrar('compartir', '');
    if (navigator.share) { try { await navigator.share(datos); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(URL_SITIO); aviso('Copié el enlace del sitio para que lo pegues donde quieras.'); }
    catch (e) { window.open('https://wa.me/?text=' + encodeURIComponent(datos.text + ' ' + URL_SITIO), '_blank', 'noopener'); }
  }));

  // Instalar como app
  let pedido = null;
  const bInst = $('instalar');
  const esIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) && !window.MSStream;
  const yaInstalada = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  if (!enClaudeX && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; if (bInst) bInst.hidden = false; });
  if (bInst && esIOS && !yaInstalada && !enClaudeX) bInst.hidden = false;
  if (bInst) bInst.addEventListener('click', async () => {
    imRegistrar('instalar', '');
    if (pedido) { pedido.prompt(); try { await pedido.userChoice; } catch (e) {} pedido = null; bInst.hidden = true; }
    else if (esIOS) $('instalar-ios').hidden = false;
  });
  $('instalar-ios-ok')?.addEventListener('click', () => { $('instalar-ios').hidden = true; });
  window.addEventListener('appinstalled', () => { if (bInst) bInst.hidden = true; aviso('Listo, la app quedó instalada.'); });
})();
}
