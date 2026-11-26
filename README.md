# Yogurt Ocad

Sitio web de **Yogurt Ocad**, yogures artesanales hechos con leche fresca y fruta de productores de la región.
Los clientes ven los sabores, arman su pedido en el carrito, lo confirman y reciben un código para seguirlo.
El pedido se guarda en MySQL y se envía por WhatsApp para coordinar la entrega.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | HTML5, CSS3 (tokens + componentes), JavaScript sin frameworks, Bootstrap 5.3 (CDN) |
| Backend | PHP 8.2 con PDO, API JSON |
| Base de datos | MySQL / MariaDB (XAMPP) |
| Servidor local | Apache de XAMPP |

No hay paso de compilación ni dependencias de npm.

## Estructura

```
YOGURT-OCAD/
├── index.html                  Redirige a frontend/
├── frontend/                   Lo que ve el cliente
│   ├── index.html              Inicio: hero 3D, sabores, opiniones, cómo pedir, contacto
│   ├── pages/
│   │   ├── carrito.html        Carrito, datos de entrega, pago y confirmación
│   │   └── preparacion.html    Proceso de elaboración y beneficios
│   └── assets/
│       ├── css/
│       │   ├── main.css        Punto de entrada (importa base y componentes)
│       │   ├── base/           tokens.css (colores, tipografía, capas), base.css
│       │   ├── components/     header, botones y formularios, tarjeta de producto,
│       │   │                   modales/panel/avisos, footer
│       │   └── pages/          home.css, cart.css, prep.css
│       ├── js/
│       │   ├── core/           config, utils, api, catalog, store (carrito), ui (modales),
│       │   │                   layout (header/footer compartidos), effects3d
│       │   └── pages/          home.js, carrito.js
│       └── img/
├── backend/
│   ├── api/                    Endpoints públicos
│   │   ├── productos.php       GET  catálogo
│   │   ├── pedidos.php         POST crear pedido · GET seguimiento por código
│   │   └── salud.php           GET  estado de PHP y la base de datos
│   ├── config/                 config.php (+ config.local.php opcional, no versionado)
│   ├── src/                    bootstrap, Database, Http/, Repositories/, Services/
│   ├── database/               schema.sql, seed.sql
│   └── .htaccess               Solo api/ es accesible desde el navegador
├── docs/
│   └── API.md                  Contrato de la API
└── .claude/skills/             Guías de diseño para Claude Code
```

## Instalación (XAMPP)

1. Copia el proyecto en `C:\xampp\htdocs\YOGURT-OCAD`.
2. En el panel de XAMPP, enciende **Apache** y **MySQL**.
3. Crea la base de datos y carga el catálogo. Puedes hacerlo en phpMyAdmin (`http://localhost/phpmyadmin` → Importar)
   con `backend/database/schema.sql` y luego `backend/database/seed.sql`, o por consola:
   ```bash
   C:\xampp\mysql\bin\mysql.exe -u root < backend/database/schema.sql
   C:\xampp\mysql\bin\mysql.exe -u root < backend/database/seed.sql
   ```
4. Abre `http://localhost/YOGURT-OCAD/`.
5. Comprueba la API en `http://localhost/YOGURT-OCAD/backend/api/salud.php`.

Si tu MySQL tiene contraseña, copia `backend/config/config.local.example.php` como `config.local.php` y escríbela allí.

### Sin backend

Si abres el frontend con Live Server o sin MySQL, el sitio sigue funcionando: usa el catálogo local de
`assets/js/core/catalog.js` y, al confirmar, ofrece enviar el pedido directamente por WhatsApp.
Mantén ese catálogo igual a `seed.sql`.

## Cómo funciona un pedido

1. El cliente añade sabores. El carrito vive en `localStorage` (clave `carrito`).
2. En `carrito.html` escribe sus datos y elige el método de pago (efectivo, Nequi, Daviplata o tarjeta).
3. Al confirmar, el frontend envía `POST backend/api/pedidos.php`. El servidor **recalcula precios desde MySQL**,
   guarda cliente, pedido e ítems en una transacción y devuelve un código (`OC-XXXXXX`).
4. El cliente envía el resumen por WhatsApp y puede consultar el estado en *Inicio → Seguir pedido*.

Los estados de un pedido son `pendiente`, `confirmado`, `en_preparacion`, `en_camino`, `entregado` y `cancelado`.
Por ahora se cambian desde phpMyAdmin (tabla `pedidos`, columna `estado`).

## Configuración del negocio

| Dato | Dónde |
|---|---|
| Costo de envío, número de WhatsApp para pedidos | `backend/config/config.php` (`negocio`) |
| Teléfono, correo, dirección, horario y redes del sitio | `frontend/assets/js/core/config.js` |
| Productos, precios y colores | Tabla `productos` (y `catalog.js` como respaldo) |

## Diseño

El sistema visual (paleta tomada del logo y la fruta, tipografías Fraunces y Outfit, efectos 3D, modales)
está documentado en `.claude/skills/yogurt-ocad-ui/SKILL.md`. Para mantenerlo:

- Header, menú móvil, panel del carrito, búsqueda y footer se generan desde `layout.js`: se editan en un solo lugar.
- Usa `Ocad.ui.dialog()`, `Ocad.ui.confirm()` y `Ocad.ui.toast()` en lugar de `alert()` o `confirm()`.
- Añade `data-tilt`, `data-depth` y `data-reveal` para los efectos 3D. Se desactivan solos con movimiento reducido.

## Pendiente

- Panel administrativo para cambiar el estado de los pedidos y editar productos.
- Pasarela de pago para tarjeta (hoy se coordina por WhatsApp).
- Fotos propias para melocotón, arequipe y mango (hoy se muestran con su color).
- Reemplazar la dirección y el correo de ejemplo por los datos reales.

## Contacto

WhatsApp: 314 614 57 27 · [info@yogurtocad.com](mailto:info@yogurtocad.com)
