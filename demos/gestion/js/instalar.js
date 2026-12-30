// Botones «Descargar app»: instalan la web como aplicación (PWA) con ícono en el escritorio/pantalla de inicio.
// Sin service worker en la copia de demostración.
const botones = [...document.querySelectorAll('.js-instalar')];
let aviso = null;
const ocultar = () => botones.forEach(b => b.classList.add('oculto'));
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) ocultar();
addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e; });
addEventListener('appinstalled', ocultar);
botones.forEach(b => b.addEventListener('click', async ev => {
  ev.preventDefault();
  if (aviso) { aviso.prompt(); const r = await aviso.userChoice; aviso = null; if (r.outcome === 'accepted') ocultar(); return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  alert(ios
    ? 'Para descargar la app: tocá Compartir (□↑) en Safari y elegí «Agregar a pantalla de inicio». Va a quedar el ícono en tu celular.'
    : 'Para descargar la app: abrí el menú del navegador (⋮) y elegí «Instalar app» o «Agregar a pantalla de inicio». Si no aparece, abrí el vínculo en Chrome.');
}));
