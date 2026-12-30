/* Flip PropUp · copia de demostración en el navegador. Datos inventados; lo que marques se guarda solo en este navegador. */
(function () {
  'use strict';
  var D = window.FP_DATOS, $app = document.getElementById('app');
  var CLAVE = 'fp_demo_v1';
  var ESTADOS = ['Para ver', 'Contactado', 'Visitado', 'Oferta hecha', 'Descartado'];
  var est = cargar();

  function cargar() {
    try { var x = JSON.parse(localStorage.getItem(CLAVE)); if (x) return x; } catch (e) {}
    var seg = {};
    ['FP-1203', 'FP-1206', 'FP-1211'].forEach(function (id, i) {
      var a = buscarAviso(id);
      seg[id] = { estado: ESTADOS[i], desde: a.historial[0].p, notas: i === 0 ? [{ t: 'Preguntar si acepta permuta.', f: Date.now() - 864e5 * 3 }] : [] };
    });
    return { seg: seg, busq: [
      { id: 1, nombre: 'Deptos chicos en Alberdi', f: { tipo: 'Departamento', barrio: 'Alberdi', max: '', m2: '', op: false } },
      { id: 2, nombre: 'Oportunidades en General Paz', f: { tipo: '', barrio: 'General Paz', max: '', m2: '', op: true } }
    ], extra: [] };
  }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(est)); } catch (e) {} }
  function avisos() { return D.avisos.concat(est.extra || []); }
  function buscarAviso(id) { return D.avisos.concat((est && est.extra) || []).filter(function (a) { return a.id === id; })[0]; }

  /* ---------- formato ---------- */
  var usd = function (v) { return 'U$S ' + Math.round(v).toLocaleString('es-AR'); };
  var pm2 = function (a) { return a.precio / a.m2; };
  var ref = function (a) { return D.barrios[a.barrio]; };
  var desc = function (a) { return (1 - pm2(a) / ref(a)) * 100; }; // positivo = más barato que la zona
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function puntaje(a) {
    var d = desc(a), baja = variacion(a);
    var p = 50 + d * 1.3 + (baja < 0 ? Math.min(15, -baja) : 0) + Math.min(8, a.publicado / 20);
    return Math.max(1, Math.min(99, Math.round(p)));
  }
  function variacion(a) { var h = a.historial; return (h[h.length - 1].p / h[0].p - 1) * 100; }
  function pct(v) { return (v < 0 ? '▼ ' : '▲ ') + Math.abs(v).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' %'; }
  function texto(d) { return Math.abs(d) < 5 ? 'en línea con' : d > 0 ? Math.round(d) + ' % más barato que' : Math.round(-d) + ' % más caro que'; }
  function toast(m) { var t = document.getElementById('toast'); t.textContent = m; t.classList.add('ver'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('ver'); }, 2200); }

  function foto(a, extra) {
    return '<span class="foto-demo" style="--h1:' + a.color[0] + ';--h2:' + a.color[1] + '"><svg viewBox="0 0 64 64" fill="none" stroke="#00F5A0" stroke-width="3" stroke-linejoin="round"><path d="M8 30 32 10l24 20"/><path d="M14 26v28h36V26"/><path d="M27 54V40h10v14"/>' + (a.tipo === 'Departamento' ? '<path d="M20 32h6M38 32h6"/>' : '<path d="M44 16v-6h6v11"/>') + '</svg></span>' + (extra || '');
  }
  function barra(a, chica) {
    var d = desc(a), pos = (Math.max(-50, Math.min(50, d)) + 50);
    var clase = d >= 10 ? 'oportunidad' : d <= -10 ? 'caro' : '';
    return '<div class="barra-valor' + (chica ? ' chica' : '') + '">' + (chica ? '' : '<div class="barra-titulo">Precio por m² contra la zona</div>') +
      '<div class="barra-pista" role="img" aria-label="' + texto(d) + ' la zona"><span class="barra-centro"></span><span class="barra-marca' + (Math.abs(d) > 50 ? ' fuera' : '') + '" style="left:' + pos + '%"></span></div>' +
      (chica ? '' : '<div class="barra-escala" aria-hidden="true"><span>50 % más caro</span><span>igual</span><span>50 % más barato</span></div>') +
      '<div class="barra-texto"><span class="' + clase + '">' + (d >= 5 ? '▼' : d <= -5 ? '▲' : '') + ' ' + texto(d) + '</span> ' + (chica ? 'la zona' : 'la referencia de ' + esc(a.barrio) + ' (' + usd(ref(a)) + '/m²)') + '</div></div>';
  }
  function tarjeta(a) {
    var sig = !!est.seg[a.id], p = puntaje(a);
    return '<article class="tarjeta"><a class="foto" href="#/aviso/' + a.id + '" aria-label="Ver ficha">' + foto(a, '<span class="portal chip">' + a.portal + '</span>' + (a.nuevo ? '<span class="nuevo">Nuevo</span>' : '')) + '</a>' +
      '<div class="cuerpo"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="precio">' + usd(a.precio) + '</span><span class="puntaje' + (p >= 70 ? ' alto' : '') + '" title="Puntaje de oportunidad">' + p + '</span></div>' +
      '<a class="titulo" href="#/aviso/' + a.id + '">' + esc(a.titulo) + '</a>' +
      '<div class="datos">' + a.m2 + ' m² · ' + a.ambientes + ' amb. · ' + usd(pm2(a)) + '/m²' + (variacion(a) < -1 ? ' · <span class="baja">' + pct(variacion(a)) + '</span>' : '') + '</div>' + barra(a, true) + '</div>' +
      '<div class="acciones"><a class="btn btn-chico" href="#/aviso/' + a.id + '">Ver ficha</a><button class="btn btn-chico' + (sig ? ' btn-activo' : '') + '" data-seguir="' + a.id + '">' + (sig ? '★ Siguiendo' : '☆ Seguir') + '</button></div></article>';
  }

  /* ---------- buscar ---------- */
  var filtros = { tipo: '', barrio: '', max: '', m2: '', op: false, orden: 'puntaje' };
  function filtrar(f) {
    var r = avisos().filter(function (a) {
      return (!f.tipo || a.tipo === f.tipo) && (!f.barrio || a.barrio === f.barrio) && (!f.max || a.precio <= +f.max) && (!f.m2 || a.m2 >= +f.m2) && (!f.op || desc(a) >= 10);
    });
    var o = f.orden || 'puntaje';
    r.sort(function (a, b) { return o === 'precio' ? a.precio - b.precio : o === 'm2' ? pm2(a) - pm2(b) : o === 'nuevos' ? a.publicado - b.publicado : puntaje(b) - puntaje(a); });
    return r;
  }
  function vistaBuscar() {
    var r = filtrar(filtros), nuevos = avisos().filter(function (a) { return a.nuevo; }).length;
    var bajas = avisos().filter(function (a) { return variacion(a) < -1; }).length;
    $app.innerHTML =
      '<div class="encabezado"><div><span class="label">Córdoba · datos de muestra</span><h1>Buscar propiedades</h1></div></div>' +
      '<div class="robot"><div><span class="punto-vivo"></span>El robot revisó los portales hoy a las 8:00: <b>' + nuevos + ' avisos nuevos</b> y <b>' + bajas + ' con baja de precio</b>.</div><button class="btn btn-chico" id="robot">Actualizar ahora</button></div>' +
      '<form class="panel filtros" id="filtros"><div class="campo"><span>Tipo</span><div class="opciones">' +
      ['', 'Departamento', 'Casa', 'PH'].map(function (t) { return '<label class="opcion"><input type="radio" name="tipo" value="' + t + '"' + (filtros.tipo === t ? ' checked' : '') + '><span>' + (t || 'Todos') + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="fila"><label class="campo"><span>Barrio</span><select name="barrio"><option value="">Todos los barrios</option>' + Object.keys(D.barrios).map(function (b) { return '<option' + (filtros.barrio === b ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select></label>' +
      '<label class="campo"><span>Precio máximo (U$S)</span><input type="number" name="max" step="5000" min="0" value="' + filtros.max + '" placeholder="Sin tope"></label>' +
      '<label class="campo"><span>Superficie mínima (m²)</span><input type="number" name="m2" min="0" value="' + filtros.m2 + '" placeholder="Cualquiera"></label>' +
      '<label class="campo"><span>Ordenar por</span><select name="orden">' + [['puntaje', 'Mejor oportunidad'], ['m2', 'Menor precio por m²'], ['precio', 'Menor precio'], ['nuevos', 'Más nuevos']].map(function (o) { return '<option value="' + o[0] + '"' + (filtros.orden === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="fila-acciones"><label class="check"><input type="checkbox" name="op"' + (filtros.op ? ' checked' : '') + '> Solo 10 % o más por debajo de la zona</label><span style="flex:1"></span><button type="button" class="btn btn-principal" id="guardarB">Guardar esta búsqueda</button></div></form>' +
      '<p class="muted" style="margin:0">' + r.length + ' avisos encontrados</p>' +
      (r.length ? '<div class="grilla">' + r.map(tarjeta).join('') + '</div>' : '<div class="vacio">No hay avisos con esos filtros. Probá ampliar el precio o el barrio.</div>') +
      '<p class="adapta">Esta app se adapta a los requerimientos de cada cliente: otros portales, otra ciudad, otros criterios de oportunidad.</p>';
    var form = document.getElementById('filtros');
    form.addEventListener('change', function () { leer(form); vistaBuscar(); });
    document.getElementById('guardarB').onclick = function () {
      var n = [filtros.tipo || 'Propiedades', filtros.barrio ? 'en ' + filtros.barrio : 'en todos los barrios'].join(' ') + (filtros.op ? ', solo oportunidades' : '');
      est.busq.push({ id: Date.now(), nombre: n, f: JSON.parse(JSON.stringify(filtros)) }); guardar(); toast('Búsqueda guardada. Te llega en el resumen diario.');
    };
    document.getElementById('robot').onclick = robot;
  }
  function leer(form) {
    var fd = new FormData(form);
    filtros = { tipo: fd.get('tipo') || '', barrio: fd.get('barrio') || '', max: fd.get('max') || '', m2: fd.get('m2') || '', op: !!fd.get('op'), orden: fd.get('orden') || 'puntaje' };
  }
  function robot() {
    var b = document.getElementById('robot'); b.disabled = true; b.textContent = 'Revisando portales…';
    setTimeout(function () {
      var n = (est.extra || []).length, barrio = Object.keys(D.barrios)[n % 8], m2 = 48 + n * 3, precio = Math.round(m2 * D.barrios[barrio] * 0.72 / 500) * 500;
      est.extra = (est.extra || []).concat([{ id: 'FP-' + (1301 + n), tipo: 'Departamento', barrio: barrio, ambientes: 2, m2: m2, precio: precio, publicado: 0, historial: [{ d: 0, p: precio }], titulo: 'Departamento de 2 ambientes en ' + barrio + ', recién publicado', cochera: false, nuevo: true, color: ['#0E4A43', '#1E293B'], portal: 'Portal A' }]);
      guardar(); filtros = { tipo: '', barrio: '', max: '', m2: '', op: false, orden: 'nuevos' }; vistaBuscar(); toast('El robot encontró 1 aviso nuevo, 28 % por debajo de la zona.');
    }, 1400);
  }

  /* ---------- ficha ---------- */
  function grafico(a) {
    var h = a.historial.slice(), W = 520, H = 180, P = 36;
    if (h.length === 1) h = [h[0], { d: 0, p: h[0].p }];
    var ps = h.map(function (x) { return x.p; }), mn = Math.min.apply(0, ps) * 0.97, mx = Math.max.apply(0, ps) * 1.03, d0 = h[0].d || 1;
    var X = function (x) { return P + (1 - x.d / d0) * (W - P * 2); }, Y = function (p) { return H - P + 10 - (p - mn) / (mx - mn || 1) * (H - P * 1.6); };
    var linea = h.map(function (x, i) { return (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(x.p).toFixed(1); }).join(' ');
    return '<div class="grafico"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Historial de precios"><path d="' + linea + '" fill="none" stroke="#00F5A0" stroke-width="3"/>' +
      h.map(function (x) { return '<circle cx="' + X(x) + '" cy="' + Y(x.p) + '" r="5" fill="#0F172A" stroke="#00F5A0" stroke-width="2.5"/><text x="' + X(x) + '" y="' + (Y(x.p) - 12) + '" text-anchor="middle">' + usd(x.p).replace('U$S ', '') + '</text><text x="' + X(x) + '" y="' + (H - 6) + '" text-anchor="middle">' + (x.d ? 'hace ' + x.d + ' d' : 'hoy') + '</text>'; }).join('') + '</svg></div>';
  }
  function calculadora(a) {
    var v = { compra: a.precio, descCompra: 8, m2: a.m2, gastosCompra: 7, refaccionM2: 250, ventaM2: Math.round(ref(a) * 1.1), descVenta: 5, gastosVenta: 4, meses: 6 };
    var et = { compra: 'Precio publicado (U$S)', descCompra: 'Descuento que esperás negociar (%)', m2: 'Superficie (m²)', gastosCompra: 'Gastos de compra (%)', refaccionM2: 'Refacción (U$S por m²)', ventaM2: 'Precio de lista al revender (U$S por m²)', descVenta: 'Descuento al cerrar la venta (%)', gastosVenta: 'Gastos de venta (%)', meses: 'Meses hasta vender' };
    return '<form class="calculadora" id="calc">' + Object.keys(v).map(function (k) { return '<label class="fila-calc"><span>' + et[k] + '</span><input type="number" min="0" name="' + k + '" value="' + v[k] + '"></label>'; }).join('') + '<div class="resultado" id="calcR"></div><p class="muted" style="margin:0;font-size:13px">El precio de reventa sugerido es la referencia de la zona más un 10 % por estar refaccionado.</p></form>';
  }
  function calcular() {
    var f = document.getElementById('calc'); if (!f) return;
    var n = function (k) { return Number(f.elements[k].value) || 0; };
    var compra = n('compra') * (1 - n('descCompra') / 100), inv = compra * (1 + n('gastosCompra') / 100) + n('refaccionM2') * n('m2');
    var venta = n('ventaM2') * n('m2') * (1 - n('descVenta') / 100) * (1 - n('gastosVenta') / 100), gan = venta - inv, roi = inv > 0 ? gan / inv * 100 : 0;
    var anual = n('meses') > 0 ? (Math.pow(1 + roi / 100, 12 / n('meses')) - 1) * 100 : 0;
    var f1 = function (x) { return x.toLocaleString('es-AR', { maximumFractionDigits: 1 }); };
    document.getElementById('calcR').innerHTML = '<span>Compra negociada</span><strong>' + usd(compra) + '</strong><span>Inversión total</span><strong>' + usd(inv) + '</strong><span>Venta neta</span><strong>' + usd(venta) + '</strong><span>Ganancia</span><strong class="' + (gan >= 0 ? 'baja' : 'suba') + '">' + usd(gan) + '</strong><span>Retorno</span><strong class="' + (roi >= 0 ? 'baja' : 'suba') + '">' + f1(roi) + ' %</strong><span>Retorno anualizado</span><strong>' + f1(anual) + ' %</strong>';
  }
  function vistaAviso(id) {
    var a = buscarAviso(id); if (!a) { location.hash = '#/buscar'; return; }
    var s = est.seg[a.id], v = variacion(a);
    $app.innerHTML = '<p class="migas"><a href="#/buscar">← Volver a la búsqueda</a></p>' +
      '<div class="encabezado"><div><span class="label">' + a.portal + ' · ' + a.id + '</span><h1>' + esc(a.titulo) + '</h1></div><div style="display:flex;gap:8px;align-items:center"><span class="puntaje' + (puntaje(a) >= 70 ? ' alto' : '') + '">Puntaje ' + puntaje(a) + '</span><button class="btn' + (s ? ' btn-activo' : ' btn-principal') + '" data-seguir="' + a.id + '">' + (s ? '★ Siguiendo' : '☆ Seguir') + '</button></div></div>' +
      '<div class="galeria">' + [0, 1, 2].map(function (i) { return '<div style="position:relative;aspect-ratio:16/10;border-radius:6px;overflow:hidden">' + foto({ color: [a.color[i % 2], a.color[(i + 1) % 2]], tipo: a.tipo }) + '</div>'; }).join('') + '</div>' +
      '<div class="ficha"><div style="display:grid;gap:24px"><section class="panel" style="display:grid;gap:16px"><div><span class="precio">' + usd(a.precio) + '</span> ' + (v < -1 ? '<span class="baja">' + pct(v) + ' desde que se publicó</span>' : '<span class="muted">sin cambios de precio</span>') + '</div>' +
      '<dl><dt>Tipo</dt><dd>' + a.tipo + '</dd><dt>Barrio</dt><dd>' + a.barrio + '</dd><dt>Superficie</dt><dd>' + a.m2 + ' m²</dd><dt>Ambientes</dt><dd>' + a.ambientes + '</dd><dt>Cochera</dt><dd>' + (a.cochera ? 'Sí' : 'No') + '</dd><dt>Precio por m²</dt><dd>' + usd(pm2(a)) + '</dd><dt>Publicado</dt><dd>' + (a.publicado ? 'hace ' + a.publicado + ' días' : 'hoy') + '</dd></dl>' + barra(a) + '</section>' +
      '<section class="panel"><h2 style="margin-bottom:12px">Historial de precios</h2>' + grafico(a) + '</section></div>' +
      '<div class="lado"><section class="panel"><h2 style="margin-bottom:12px">Calculadora de inversión</h2>' + calculadora(a) + '</section>' +
      '<section class="panel" style="display:grid;gap:12px"><h2>Mi seguimiento</h2>' + (s ? '<label class="campo"><span>Estado</span><select class="estado-sel" data-estado="' + a.id + '">' + ESTADOS.map(function (e) { return '<option' + (s.estado === e ? ' selected' : '') + '>' + e + '</option>'; }).join('') + '</select></label>' +
      '<div class="notas">' + (s.notas.length ? s.notas.map(function (n) { return '<div class="nota"><div class="muted" style="font-size:13px">' + new Date(n.f).toLocaleDateString('es-AR') + '</div>' + esc(n.t) + '</div>'; }).join('') : '<p class="muted" style="margin:0">Todavía no hay notas.</p>') + '</div>' +
      '<form id="nota" class="campo"><textarea name="t" placeholder="Ej.: llamar al dueño el lunes" aria-label="Nueva nota"></textarea><button class="btn btn-chico">Agregar nota</button></form>' : '<p class="muted" style="margin:0">Seguí este aviso para cargar notas y recibir sus bajas de precio en el resumen diario.</p>') + '</section></div></div>';
    calcular();
    document.getElementById('calc').addEventListener('input', calcular);
    var fn = document.getElementById('nota');
    if (fn) fn.onsubmit = function (e) { e.preventDefault(); var t = fn.elements.t.value.trim(); if (!t) return; est.seg[a.id].notas.unshift({ t: t, f: Date.now() }); guardar(); vistaAviso(id); toast('Nota guardada'); };
  }

  /* ---------- seguimientos ---------- */
  function vistaSeguimientos() {
    var ids = Object.keys(est.seg);
    $app.innerHTML = '<div class="encabezado"><div><span class="label">' + ids.length + ' avisos</span><h1>Mis seguimientos</h1></div></div>' +
      (ids.length ? '<div class="tabla-envoltorio"><table><thead><tr><th></th><th>Aviso</th><th>Precio</th><th>Desde que lo seguís</th><th>Estado</th><th>Publicado</th></tr></thead><tbody>' +
        ids.map(function (id) {
          var a = buscarAviso(id), s = est.seg[id]; if (!a) return '';
          var v = (a.precio / s.desde - 1) * 100;
          return '<tr><td><a href="#/aviso/' + id + '" style="display:block;position:relative;width:88px;height:60px;border-radius:6px;overflow:hidden">' + foto(a) + '</a></td><td><a href="#/aviso/' + id + '">' + esc(a.titulo) + '</a><div class="muted" style="font-size:13px">' + a.m2 + ' m² · ' + usd(pm2(a)) + '/m²</div></td><td class="num">' + usd(a.precio) + '</td><td>' + (Math.abs(v) < 0.5 ? '<span class="muted">sin cambios</span>' : '<span class="' + (v < 0 ? 'baja' : 'suba') + '">' + pct(v) + '</span>') + '</td><td><select class="estado-sel" data-estado="' + id + '" aria-label="Estado">' + ESTADOS.map(function (e) { return '<option' + (s.estado === e ? ' selected' : '') + '>' + e + '</option>'; }).join('') + '</select></td><td class="num">' + a.publicado + ' días</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="vacio">Todavía no seguís ningún aviso. Tocá ☆ Seguir en una propiedad.</div>') +
      '<p class="adapta">Cada mañana llega un resumen por email con las bajas de precio de lo que seguís. En esta demo no se envía nada.</p>';
  }

  /* ---------- búsquedas ---------- */
  function vistaBusquedas() {
    $app.innerHTML = '<div class="encabezado"><div><span class="label">Se revisan todos los días</span><h1>Búsquedas guardadas</h1></div><a class="btn btn-principal" href="#/buscar">Nueva búsqueda</a></div>' +
      (est.busq.length ? '<div class="grilla">' + est.busq.map(function (b) {
        var r = filtrar(b.f), n = r.filter(function (a) { return a.nuevo; }).length;
        return '<div class="panel" style="display:grid;gap:10px"><h2>' + esc(b.nombre) + '</h2><div class="elegidos">' + [b.f.tipo || 'Todos los tipos', b.f.barrio || 'Todos los barrios', b.f.max ? 'hasta ' + usd(b.f.max) : '', b.f.op ? 'Solo oportunidades' : ''].filter(Boolean).map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') + '</div><p style="margin:0">' + r.length + ' avisos' + (n ? ' · <span class="baja">' + n + ' nuevos</span>' : '') + '</p><div style="display:flex;gap:8px"><button class="btn btn-chico btn-principal" data-ver="' + b.id + '">Ver resultados</button><button class="btn btn-chico" data-borrar="' + b.id + '">Borrar</button></div></div>';
      }).join('') + '</div>' : '<div class="vacio">No guardaste búsquedas todavía.</div>');
  }

  /* ---------- mercado ---------- */
  function mediana(xs) { xs = xs.slice().sort(function (a, b) { return a - b; }); var m = Math.floor(xs.length / 2); return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2; }
  function vistaMercado() {
    var todos = avisos(), med = mediana(todos.map(pm2)), bajas = todos.filter(function (a) { return variacion(a) < -1; });
    var porB = Object.keys(D.barrios).map(function (b) { var xs = todos.filter(function (a) { return a.barrio === b; }); return { b: b, n: xs.length, med: mediana(xs.map(pm2)), ref: D.barrios[b], op: xs.filter(function (a) { return desc(a) >= 10; }).length }; });
    var mx = Math.max.apply(0, porB.map(function (x) { return x.med; }));
    var top = todos.slice().sort(function (a, b) { return desc(b) - desc(a); }).slice(0, 5), caen = bajas.slice().sort(function (a, b) { return variacion(a) - variacion(b); }).slice(0, 5);
    var item = function (a, s) { return '<li><a class="item-enlace" href="#/aviso/' + a.id + '"><span style="position:relative;width:76px;height:76px;border-radius:6px;overflow:hidden;flex:none">' + foto(a) + '</span><span class="item-texto"><span class="item-titulo">' + esc(a.titulo) + '</span><strong>' + usd(a.precio) + '</strong><span class="item-senal senal-caliente">' + s + '</span></span></a></li>'; };
    $app.innerHTML = '<div class="mercado" style="display:grid;gap:24px"><div class="encabezado"><div><span class="label">Córdoba · datos de muestra</span><h1>Mercado</h1><p class="como-leer">Cómo leerlo: comparamos el <strong>precio por m²</strong> de cada aviso con la referencia de su barrio. Más abajo de la referencia, mejor oportunidad.</p></div></div>' +
      '<div class="datos-mercado"><div class="dato-mercado"><div class="dato-titulo">Avisos activos</div><div class="dato-valor">' + todos.length + '</div><div class="dato-detalle">en 8 barrios</div></div><div class="dato-mercado"><div class="dato-titulo">Mediana U$S/m²</div><div class="dato-valor">' + usd(med) + '</div><div class="dato-detalle">todos los tipos</div></div><div class="dato-mercado"><div class="dato-titulo">Con baja de precio</div><div class="dato-valor">' + bajas.length + '</div><div class="dato-detalle">desde que se publicaron</div></div><div class="dato-mercado"><div class="dato-titulo">Oportunidades</div><div class="dato-valor">' + todos.filter(function (a) { return desc(a) >= 10; }).length + '</div><div class="dato-detalle">10 % o más bajo la zona</div></div></div>' +
      '<div class="columnas-oportunidades"><section class="panel"><h2>Más baratos que su zona</h2><ul class="lista-oportunidades">' + top.map(function (a) { return item(a, texto(desc(a)) + ' la zona'); }).join('') + '</ul></section><section class="panel"><h2>Bajaron de precio</h2><ul class="lista-oportunidades">' + caen.map(function (a) { return item(a, pct(variacion(a)) + ' en ' + a.publicado + ' días'); }).join('') + '</ul></section></div>' +
      '<section class="panel"><h2 style="margin-bottom:12px">Por barrio</h2><div class="tabla-scroll"><table class="tabla-mercado"><thead><tr><th>Barrio</th><th>Mediana U$S/m²</th><th class="num">Referencia</th><th class="num">Avisos</th><th class="num">Oportunidades</th></tr></thead><tbody>' +
      porB.map(function (x) { return '<tr><td>' + x.b + '</td><td><div class="celda-barra"><div class="barra-h"><span style="width:' + (x.med / mx * 100) + '%"></span></div><span class="num">' + usd(x.med) + '</span></div></td><td class="num">' + usd(x.ref) + '</td><td class="num">' + x.n + '</td><td class="num">' + x.op + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +
      '<p class="adapta">Las referencias por barrio de esta demo son inventadas. En la versión real salen de los avisos que junta el robot y se ajustan a la zona de cada cliente.</p></div>';
  }

  /* ---------- eventos y rutas ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-seguir],[data-ver],[data-borrar]'); if (!t) return;
    if (t.dataset.seguir) {
      var id = t.dataset.seguir;
      if (est.seg[id]) { delete est.seg[id]; toast('Dejaste de seguir el aviso'); } else { est.seg[id] = { estado: 'Para ver', desde: buscarAviso(id).precio, notas: [] }; toast('Aviso agregado a tus seguimientos'); }
      guardar(); ruta();
    } else if (t.dataset.ver) {
      var b = est.busq.filter(function (x) { return String(x.id) === t.dataset.ver; })[0]; filtros = Object.assign({ orden: 'puntaje' }, b.f); location.hash = '#/buscar';
    } else if (t.dataset.borrar) {
      est.busq = est.busq.filter(function (x) { return String(x.id) !== t.dataset.borrar; }); guardar(); vistaBusquedas(); toast('Búsqueda borrada');
    }
  });
  document.addEventListener('change', function (e) {
    var id = e.target.dataset && e.target.dataset.estado;
    if (id && est.seg[id]) { est.seg[id].estado = e.target.value; guardar(); toast('Estado: ' + e.target.value); }
  });
  function ruta() {
    var h = location.hash.replace(/^#\/?/, '').split('/');
    document.querySelectorAll('#nav a').forEach(function (a) { a.toggleAttribute('aria-current', a.getAttribute('href') === '#/' + h[0]); if (a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'page'); });
    if (h[0] === 'aviso') vistaAviso(h[1]);
    else if (h[0] === 'seguimientos') vistaSeguimientos();
    else if (h[0] === 'busquedas') vistaBusquedas();
    else if (h[0] === 'mercado') vistaMercado();
    else vistaBuscar();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', ruta);
  ruta();
})();
