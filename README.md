# Intelligent Microapps · Celeste Ahumada

Sitio de presentación de la consultora: video, qué son las microapps, apps para probar, diagnóstico rápido, soluciones por área, proceso de trabajo, calculadora de ahorro y contacto.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La página |
| `styles.css` | Estilos (colores de la marca) |
| `app.js` | Demos, diagnóstico, calculadora y contacto |
| `config.js` | **Lo único que hace falta editar**: video y datos de contacto |
| `assets/` | Logo, ícono y logos de las apps |
| `mi-plata/` | Mi plata: app gratuita y de uso real, abierta a cualquiera (no es una demo) |
| `demos/` | Copias de prueba de las apps, con datos inventados y entrada directa |
| `video/` | Video sin sonido que arranca solo, portada y guion |

Todas las copias de prueba usan datos inventados y no envían nada; lo que se carga queda solo en el navegador de quien las usa. El video con sonido se toma de YouTube (`videoYouTube` en `config.js`).

## Publicarlo con GitHub Pages

1. En el repositorio: **Settings → General → Danger Zone → Change visibility → Public**.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main / (root) → Save**.
3. En uno o dos minutos queda en `https://ahumadaceleste.github.io/intelligent-microapps/`.

### Dirección con nombre de marca

- **Gratis:** crear una organización de GitHub llamada `intelligentmicroapps`, transferirle este repositorio con el nombre `intelligentmicroapps.github.io` y activar Pages. Queda en `https://intelligentmicroapps.github.io`.
- **Dominio propio:** comprar por ejemplo `intelligentmicroapps.com` o `.com.ar`, escribirlo en **Settings → Pages → Custom domain** y cargar los registros DNS que indica GitHub.
