// Hilo de comentarios con @menciones (tareas, eventos y actas).
import { llamar } from '../api.js';
import { h, avatar, avisarError, momentoLegible, textoConMenciones, confirmar } from '../ui.js';
import { estado, persona, esAdmin, esLector } from '../estado.js';

export function bloqueComentarios(tipo, refId, titulo = 'Comentarios') {
  const lista = h('div', { class: 'lista-comentarios' }, h('p', { class: 'cargando', text: 'Cargando comentarios…' }));
  const raiz = h('section', { class: 'comentarios', 'aria-label': titulo }, h('h3', { text: titulo }), lista);
  let comentarios = [];

  if (!esLector() || tipo === 'sugerencia') { // en sugerencias participan también quienes tienen solo lectura
    const texto = h('textarea', { rows: 2, placeholder: 'Escribí un comentario. Usá @Nombre para avisarle a alguien.', 'aria-label': 'Nuevo comentario' });
    const enviar = h('button', { class: 'boton boton--primario', type: 'button' }, 'Comentar');
    const mandar = async () => {
      const t = texto.value.trim();
      if (!t) return;
      enviar.disabled = true;
      try {
        const c = await llamar('comentario.agregar', { tipo, refId, texto: t });
        comentarios.push(c);
        texto.value = '';
        pintar();
      } catch (e) { avisarError(e); } finally { enviar.disabled = false; }
    };
    enviar.addEventListener('click', mandar);
    texto.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) mandar(); });
    raiz.append(h('div', { class: 'nuevo-comentario' }, texto, enviar));
  }

  function pintar() {
    lista.replaceChildren();
    if (!comentarios.length) { lista.append(h('p', { class: 'sin-comentarios', style: { color: 'var(--tinta-suave)' }, text: 'Todavía no hay comentarios.' })); return; }
    comentarios.forEach((c) => {
      const autor = persona(c.autorId);
      const puedeBorrar = esAdmin() || c.autorId === estado.yo.id;
      lista.append(h('article', { class: 'comentario' },
        avatar(autor),
        h('div', { class: 'comentario__cuerpo' },
          h('header', {}, h('strong', { text: autor ? autor.nombreCorto : 'Alguien' }), h('small', { text: momentoLegible(c.fecha) }),
            puedeBorrar ? h('button', { type: 'button', onclick: async () => {
              if (!(await confirmar('¿Borrar este comentario?', { textoSi: 'Borrar', peligro: true }))) return;
              try { await llamar('comentario.eliminar', { id: c.id }); comentarios = comentarios.filter((x) => x.id !== c.id); pintar(); } catch (e) { avisarError(e); }
            } }, 'Borrar') : null),
          h('div', { class: 'comentario__texto' }, textoConMenciones(c.texto, estado.integrantes)))));
    });
  }

  llamar('comentarios.listar', { tipo, refId })
    .then((r) => { comentarios = r; pintar(); })
    .catch((e) => { lista.replaceChildren(h('p', { text: e.message })); });
  return raiz;
}
