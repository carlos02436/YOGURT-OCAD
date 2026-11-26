/* ==========================================================================
   Carrito (localStorage). Emite "ocad:carrito" en cada cambio, también
   cuando cambia en otra pestaña.
   ========================================================================== */
(function (O) {
    'use strict';

    const KEY = 'carrito';
    const MAX = 50;

    function read() {
        try {
            const raw = JSON.parse(localStorage.getItem(KEY)) || [];
            return Array.isArray(raw)
                ? raw
                    .map(i => ({
                        id: Number(i.id),
                        slug: i.slug || null,
                        nombre: String(i.nombre || ''),
                        precio: Number(i.precio) || 0,
                        cantidad: Math.min(MAX, Math.max(1, parseInt(i.cantidad, 10) || 1)),
                    }))
                    .filter(i => i.id > 0 && i.nombre)
                : [];
        } catch (e) {
            return [];
        }
    }

    function write(items, detail = {}) {
        localStorage.setItem(KEY, JSON.stringify(items));
        document.dispatchEvent(new CustomEvent('ocad:carrito', { detail: { items, ...detail } }));
    }

    O.cart = {
        MAX,
        items: read,

        count() {
            return read().reduce((n, i) => n + i.cantidad, 0);
        },

        subtotal() {
            return read().reduce((n, i) => n + i.precio * i.cantidad, 0);
        },

        add(producto, cantidad = 1) {
            const items = read();
            const found = items.find(i => i.id === Number(producto.id));
            if (found) {
                found.cantidad = Math.min(MAX, found.cantidad + cantidad);
            } else {
                items.push({
                    id: Number(producto.id),
                    slug: producto.slug,
                    nombre: producto.nombre,
                    precio: Number(producto.precio),
                    cantidad: Math.min(MAX, cantidad),
                });
            }
            write(items, { accion: 'agregar', id: Number(producto.id) });
        },

        setQty(id, cantidad) {
            const items = read();
            const found = items.find(i => i.id === Number(id));
            if (!found) return;
            if (cantidad < 1) return this.remove(id);
            found.cantidad = Math.min(MAX, cantidad);
            write(items, { accion: 'cantidad', id: Number(id) });
        },

        /** Quita un producto y lo devuelve (para poder deshacer). */
        remove(id) {
            const items = read();
            const index = items.findIndex(i => i.id === Number(id));
            if (index === -1) return null;
            const [removed] = items.splice(index, 1);
            write(items, { accion: 'quitar', id: Number(id) });
            return { item: removed, index };
        },

        restore({ item, index }) {
            const items = read();
            if (items.some(i => i.id === item.id)) return;
            items.splice(Math.min(index, items.length), 0, item);
            write(items, { accion: 'restaurar', id: item.id });
        },

        clear() {
            write([], { accion: 'vaciar' });
        },

        /** Actualiza nombres y precios con el catálogo vigente y quita lo que ya no existe. */
        sync(catalogo) {
            const items = read();
            let changed = false;
            const next = items.filter(i => {
                const p = catalogo.find(c => Number(c.id) === i.id);
                if (!p) { changed = true; return false; }
                if (p.precio !== i.precio || p.nombre !== i.nombre || p.slug !== i.slug) {
                    Object.assign(i, { precio: p.precio, nombre: p.nombre, slug: p.slug });
                    changed = true;
                }
                return true;
            });
            if (changed) write(next, { accion: 'sincronizar' });
        },
    };

    window.addEventListener('storage', e => {
        if (e.key === KEY) {
            document.dispatchEvent(new CustomEvent('ocad:carrito', { detail: { items: read(), accion: 'externo' } }));
        }
    });
})(window.Ocad);
