// Fecha y clima actual de Córdoba Capital (Open-Meteo: servicio público y gratuito, sin clave).
// No se envía ningún dato de la persona: solo se pide el clima de una coordenada fija.
const URL_CLIMA = 'https://api.open-meteo.com/v1/forecast?latitude=-31.4135&longitude=-64.1811&current=temperature_2m,weather_code,is_day&timezone=America%2FArgentina%2FCordoba';
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Códigos de la Organización Meteorológica Mundial → texto e ícono
function describir(codigo) {
  if (codigo === 0) return { texto: 'Despejado', icono: 'sol' };
  if (codigo <= 2) return { texto: 'Algo nublado', icono: 'solnube' };
  if (codigo === 3) return { texto: 'Nublado', icono: 'nube' };
  if (codigo <= 48) return { texto: 'Niebla', icono: 'nube' };
  if (codigo <= 67 || (codigo >= 80 && codigo <= 82)) return { texto: 'Lluvia', icono: 'lluvia' };
  if (codigo <= 77 || codigo === 85 || codigo === 86) return { texto: 'Nieve', icono: 'nube' };
  return { texto: 'Tormenta', icono: 'tormenta' };
}

const ICONOS = {
  sol: '<circle cx="12" cy="12" r="4.5" fill="#D0A050" stroke="none"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="#D0A050"/>',
  luna: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="#F4F4F4" stroke="none"/>',
  solnube: '<circle cx="9" cy="9" r="3.5" fill="#D0A050" stroke="none"/><path d="M7.5 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.5A2.8 2.8 0 0 0 7.5 19z" fill="#FFFFFF" stroke="none"/>',
  nube: '<path d="M6.5 19h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.7A3.2 3.2 0 0 0 6.5 19z" fill="#FFFFFF" stroke="none"/>',
  lluvia: '<path d="M6.5 15h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.7A3.2 3.2 0 0 0 6.5 15z" fill="#FFFFFF" stroke="none"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3" stroke="#66AADE"/>',
  tormenta: '<path d="M6.5 14h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.7A3.2 3.2 0 0 0 6.5 14z" fill="#FFFFFF" stroke="none"/><path d="M12.5 15l-2 3.5h3l-2 3.5" stroke="#66AADE"/>'
};

export function fechaHoyCorta() {
  const d = new Date();
  return DIAS[d.getDay()] + ' ' + d.getDate() + ' ' + MESES[d.getMonth()];
}

let ultimo = null;

export async function mostrarClima(contenedor) {
  if (!contenedor) return;
  const pintar = (temp, desc, esDia) => {
    const nombreIcono = desc.icono === 'sol' && !esDia ? 'luna' : desc.icono;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = ICONOS[nombreIcono]; // contenido fijo definido arriba, nunca datos externos
    const fecha = document.createElement('span');
    fecha.textContent = fechaHoyCorta() + ' ·';
    const grados = document.createElement('strong');
    grados.textContent = Math.round(temp) + '°';
    const lugar = document.createElement('span');
    lugar.textContent = 'Córdoba · ' + desc.texto;
    contenedor.replaceChildren(fecha, svg, grados, lugar);
    contenedor.title = 'Clima actual en Córdoba Capital: ' + Math.round(temp) + ' °C, ' + desc.texto.toLowerCase();
    contenedor.classList.remove('oculto');
  };
  try {
    if (!ultimo || Date.now() - ultimo.momento > 30 * 60 * 1000) {
      const r = await fetch(URL_CLIMA, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) throw new Error('clima no disponible');
      const d = await r.json();
      const actual = d.current || {};
      if (typeof actual.temperature_2m !== 'number') throw new Error('respuesta incompleta');
      ultimo = { momento: Date.now(), temp: actual.temperature_2m, codigo: Number(actual.weather_code), dia: actual.is_day !== 0 };
    }
    pintar(ultimo.temp, describir(ultimo.codigo), ultimo.dia);
  } catch (e) {
    // Sin clima: se muestra solo la fecha
    contenedor.textContent = fechaHoyCorta();
    contenedor.classList.remove('oculto');
  }
  clearTimeout(mostrarClima._t);
  mostrarClima._t = setTimeout(() => mostrarClima(contenedor), 30 * 60 * 1000);
}
