---
name: yogurt-ocad-ui
description: Sistema de diseño, estructura y efectos 3D de Yogurt Ocad. Úsala antes de crear o modificar cualquier página, sección, modal, tarjeta, botón o estilo del sitio (frontend/), al añadir animaciones o efectos 3D, y al tocar la API PHP o la base de datos MySQL (backend/).
---

# Yogurt Ocad — UI moderna con profundidad 3D

Proyecto servido con XAMPP en `http://localhost/YOGURT-OCAD/` (redirige a `frontend/`).
Frontend en HTML + CSS + JS sin frameworks (Bootstrap 5.3 por CDN). Backend en PHP 8 + PDO + MySQL.
No hay build ni npm. (Ignora versiones antiguas del README que hablaban de React/Node/MongoDB.)

## Dónde va cada cosa

| Necesitas… | Archivo |
|---|---|
| Colores, tipografías, radios, capas (z-index), alturas del header | `frontend/assets/css/base/tokens.css` |
| Header, menú de sabores, menú móvil, panel del carrito, búsqueda, footer | `frontend/assets/js/core/layout.js` (HTML) + `components/header.css`, `footer.css`, `overlays.css` |
| Modales, confirmaciones, avisos | `Ocad.ui.dialog / confirm / toast / product` en `core/ui.js`; estilos en `components/overlays.css` |
| Carrito | `Ocad.cart` en `core/store.js` (localStorage `carrito`, evento `ocad:carrito`) |
| Productos | `Ocad.catalog` en `core/catalog.js` (API con respaldo local, evento `ocad:catalogo`) |
| Llamadas al backend | `Ocad.api` en `core/api.js` |
| Datos del negocio (WhatsApp, horario, dirección) | `core/config.js`; envío y WhatsApp de pedidos también en `backend/config/config.php` |
| Estilos de una sola página | `frontend/assets/css/pages/*.css` |
| Lógica de una sola página | `frontend/assets/js/pages/*.js` |
| Endpoints | `backend/api/*.php` → `src/Services`, `src/Repositories` |
| Esquema / datos | `backend/database/schema.sql`, `seed.sql` |

## Plantilla de página

```html
<head>
  <meta name="ocad-base" content="../">   <!-- "" en frontend/, "../" en frontend/pages/ -->
  Bootstrap Icons → Bootstrap CSS → Google Fonts → assets/css/main.css → assets/css/pages/<pagina>.css
</head>
<body data-page="<inicio|carrito|preparacion|…>">
  <div id="layout-header"></div>
  core: config → utils → api → catalog → store → ui → effects3d → layout   (bloqueantes, sin parpadeo)
  <main id="contenido" class="site-main"> … </main>
  <div id="layout-footer"></div>
  bootstrap.bundle.min.js (5.3.3, una sola vez) → assets/js/pages/<pagina>.js
</body>
```

Para un enlace nuevo en el menú, edita `NAV` en `layout.js`: se actualizan header, menú móvil y footer.

## Tokens (colores medidos del logo)

Logo: negro del monograma `#000`, verde de las hojas `#1F6026`, caramelo de los números `#A4825A`,
crema del chorro de leche `#E7DFCE`.

```
--leche      #F7F2E9   fondo crema, con brillos de caramelo (arriba izq.) y verde (abajo der.)
--superficie #FFFDF9   tarjetas, modales, inputs
--tinta      #1A1614   texto (negro del monograma, cálido)
--primario   #1F6026   acción principal: clase .btn-primario (Añadir, Hacer pedido, Confirmar)
--hoja       #1F6026   éxito, foco, enlaces; usa --hoja-texto para texto (se aclara en oscuro)
--arequipe   #A4825A   subrayado del menú, estrellas, selección; --arequipe-2 para texto
--mora       #1E4A26   verde profundo (testimonios, seguimiento)  · nombre heredado
--mora-2     #15120F   negro de marca (barra superior, footer)      · nombre heredado
--fresa      #C8323F   SOLO errores y acciones destructivas (.btn-vaciar)
```
Cada sabor trae `color` y `colorTexto` desde la base de datos → variables `--sabor` y `--tinta-sabor`.

Tipografía: **Fraunces** (títulos, precios; eje `SOFT` 100) + **Outfit** (texto, botones, formularios).
Radios con jerarquía: 28px contenedores y modales, 18px tarjetas, 14px opciones, 10px inputs, 999px botones.

## Tema claro / oscuro

- `<html data-theme="claro|oscuro">` (+ `data-bs-theme`). Un script en el `<head>` de cada página lo aplica
  antes de pintar; `Ocad.theme.toggle()` lo cambia y lo guarda en localStorage (`ocad-tema`).
  Sin elección guardada, sigue el tema del sistema.
- **Nunca** escribas `#fff` como fondo: usa `var(--superficie)` (tarjetas, modales, inputs) o `var(--leche)` (página).
  Excepción: detrás del logo (PNG con fondo blanco).
- Elementos invertidos = `background: var(--tinta); color: var(--leche);` → se invierten solos en ambos temas.
- Bordes: `var(--linea)` (suave) o `var(--linea-fuerte)`. Nada de `rgba(35, 20, 31, …)` sueltos.
- Lo que debe verse oscuro siempre (avisos, testimonios) usa colores fijos o `var(--mora)`.

## Capas

`--z-flotante 1020` < `--z-header 1040` < `--z-drawer 1060` < `--z-modal 1070` < `--z-toast 1090`.
El header está por encima de todo el contenido de la página; solo los diálogos y paneles lo cubren.
Nunca uses `z-index: 9999` sueltos: usa estas variables.

## Modales y avisos

- **Nunca** `alert()` ni `confirm()`. Usa:
  - `await Ocad.ui.confirm({ title, text, confirmLabel, tone: 'peligro' })` → true/false
  - `await Ocad.ui.dialog({ tone: 'exito'|'peligro'|'aviso'|'info', icon, title, html, actions })`
  - `Ocad.ui.toast(texto, { tone, action: { label: 'Deshacer', onClick } })`
- Acciones destructivas pequeñas (quitar un producto) → aviso con "Deshacer". Acciones grandes (vaciar) → confirmación.
- El botón principal va a la derecha y su texto dice lo que pasa: "Confirmar pedido", "Vaciar carrito".
- Todo texto que venga de datos se inserta con `Ocad.utils.esc()`.

## Efectos 3D

- `data-tilt="8"` en una tarjeta → se inclina con el puntero; hijos con `data-depth="40"` salen hacia el frente.
- `data-parallax-stage` en el hero; capas con `data-depth` se mueven según su profundidad.
- `data-reveal` solo en bloques principales.
- Para contenido creado con JS, llama `Ocad.effects.refresh(contenedor)`.
- **Nunca pongas `data-depth` (translateZ + preserve-3d) en un contenedor con botones o enlaces dentro.**
  Chrome calcula mal el clic del ratón en esas capas: el `mousedown` cae en el elemento de atrás y el botón
  "no funciona". La profundidad va solo en imágenes y decoración; el texto y los controles quedan planos.
  Pruébalo con clics reales (CDP `Input.dispatchMouseEvent`), no con `element.click()`, que no lo detecta.
- Se desactivan con `prefers-reduced-motion` y el tilt no corre en pantallas táctiles.

## Reglas de diseño

1. Un solo momento protagonista por página (inicio: hero 3D). El resto, sobrio.
2. Nada de etiquetas en MAYÚSCULAS sobre los títulos ni "A · B" en textos de interfaz. Numerar solo
   secuencias reales (pasos de Preparación, cómo pedir, pasos del checkout).
3. Español, frases cortas, sin relleno. Los errores dicen qué pasó y cómo arreglarlo.
4. Accesibilidad: foco visible con `--hoja`, contraste AA, `alt` descriptivo, todo usable con teclado.
5. Responsive desde 360px. Revisar en 360, 768 y 1440.
6. Sin estilos inline nuevos; crea clases en el CSS que corresponda.

## Backend

- Todo endpoint empieza con `$config = require __DIR__ . '/../src/bootstrap.php';` y responde con `Response::ok/error`.
- Consultas siempre preparadas (PDO). Los precios se calculan en el servidor.
- Solo `backend/api/` es público (`.htaccess`). Credenciales locales en `config/config.local.php` (gitignored).
- Si cambias `seed.sql`, actualiza también el catálogo de respaldo en `catalog.js`.
