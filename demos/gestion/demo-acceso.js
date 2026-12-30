/* Acceso directo a las copias de demostración de Intelligent Microapps (sin usuario ni clave).
   Todas las copias usan datos inventados. */
(function () {
  var cfg = window.DEMO || {};
  var SITIO = 'https://claude.ai/artifact/HeGgthEDkniQ122tjyK3se';
  var enClaude = /claude|anthropic/i.test(location.hostname);
  var volver = enClaude ? SITIO : (cfg.raiz || '../../') + 'index.html#apps';
  var css = document.createElement('style');
  css.textContent = '.im-banda{position:fixed;left:0;right:0;bottom:0;z-index:99998;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;padding:7px 12px;background:#0a1626;color:#eaf4f7;font:600 13px/1.3 Inter,system-ui,sans-serif;border-top:2px solid #2de0b5}.im-banda a{color:#2de0b5}';
  document.head.appendChild(css);
  function iniciar() {
    var b = document.createElement('div');
    b.className = 'im-banda';
    b.innerHTML = 'Demo de Intelligent Microapps · datos inventados · <a href="' + volver + '" target="_top">Volver al sitio</a>';
    document.body.appendChild(b);
    document.body.style.paddingBottom = '38px';
    Array.prototype.forEach.call(document.querySelectorAll('[data-volver]'), function (a) { a.href = volver; a.target = '_top'; });
    try { sessionStorage.setItem('im_demo', '1'); } catch (e) {}
    if (typeof cfg.entrar === 'function') setTimeout(cfg.entrar, cfg.espera || 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
