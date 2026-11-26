# API de Yogurt Ocad

Base: `http://localhost/YOGURT-OCAD/backend/api/`

Todas las respuestas son JSON con este formato:

```json
{ "ok": true,  "data": { } }
{ "ok": false, "error": "Mensaje para mostrar al cliente", "campos": { "telefono": "..." } }
```

`campos` solo aparece en errores de validación (422).

## GET `productos.php`

Catálogo de productos activos, ordenado.

```json
{
  "ok": true,
  "data": {
    "productos": [
      {
        "id": 1, "slug": "mora", "nombre": "Yogurt de Mora",
        "descripcion": "…", "precio": 10000, "presentacion": "1 litro",
        "color": "#4B1D45", "colorTexto": "#FFFFFF",
        "imagen": "assets/img/mora2.jpg", "calificacion": 4
      }
    ],
    "envio": 5000,
    "whatsapp": "573146145727"
  }
}
```

`imagen` es relativa a `/frontend` y puede ser `null`. En ese caso el sabor se muestra con su `color`.

## POST `pedidos.php`

Crea un pedido. Cuerpo (`Content-Type: application/json`):

```json
{
  "nombre": "Ana Torres",
  "telefono": "3001234567",
  "direccion": "Calle 10 # 4-21, Barrio Centro",
  "notas": "Apartamento 302",
  "metodoPago": "nequi",
  "items": [{ "id": 1, "cantidad": 2 }, { "id": 4, "cantidad": 1 }]
}
```

| Campo | Regla |
|---|---|
| `nombre` | 3 a 120 caracteres |
| `telefono` | 7 a 15 dígitos (se ignoran espacios y signos) |
| `direccion` | 6 a 255 caracteres |
| `notas` | Opcional, hasta 500 caracteres |
| `metodoPago` | `efectivo`, `nequi`, `daviplata` o `tarjeta` |
| `items` | De 1 a 30 productos activos, cantidad de 1 a 50. Los repetidos se suman. |

Los precios del cliente se ignoran: el servidor los toma de la tabla `productos`.
El cliente se identifica por teléfono; si ya existe, se actualizan su nombre y dirección.

**201**

```json
{
  "ok": true,
  "data": {
    "codigo": "OC-7K3P9Q", "estado": "pendiente", "metodoPago": "nequi",
    "subtotal": 30000, "envio": 5000, "total": 35000,
    "items": [{ "nombre": "Yogurt de Mora", "precio": 10000, "cantidad": 2, "subtotal": 20000 }],
    "whatsapp": "573146145727"
  }
}
```

**422**: datos no válidos (ver `campos`). **500**: error del servidor o de la base de datos.

## GET `pedidos.php?codigo=OC-XXXXXX`

Estado público de un pedido. No devuelve teléfono ni dirección; del cliente solo devuelve el primer nombre.

```json
{
  "ok": true,
  "data": {
    "codigo": "OC-7K3P9Q", "estado": "en_camino", "metodoPago": "nequi", "cliente": "Ana",
    "subtotal": 30000, "envio": 5000, "total": 35000,
    "creadoEn": "2026-11-26 17:31:02", "actualizadoEn": "2026-11-26 18:02:10",
    "items": [ ]
  }
}
```

**404**: no existe un pedido con ese código. **422**: formato de código no válido.

## GET `salud.php`

```json
{ "ok": true, "data": { "php": "8.2.12", "baseDeDatos": "conectada", "productosActivos": 6 } }
```
