/* ==========================================================================
   Catálogo de productos
   Se carga desde la API (MySQL). Si el backend no está disponible —por
   ejemplo al abrir con Live Server— se usa esta copia local, que debe
   coincidir con backend/database/seed.sql.
   ========================================================================== */
(function (O) {
    'use strict';

    const LOCAL = [
        { id: 1, slug: 'mora', nombre: 'Yogurt de Mora', descripcion: 'Moras frescas mezcladas con yogur cremoso. Ácido, profundo y muy natural.', precio: 10000, presentacion: '1 litro', color: '#4B1D45', colorTexto: '#FFFFFF', imagen: 'assets/img/mora2.jpg', calificacion: 4.0 },
        { id: 2, slug: 'melocoton', nombre: 'Yogurt de Melocotón', descripcion: 'Trozos de melocotón en almíbar suave. Dulce y perfecto para el desayuno.', precio: 10000, presentacion: '1 litro', color: '#F29E6B', colorTexto: '#FFFFFF', imagen: null, calificacion: 4.0 },
        { id: 3, slug: 'kumis', nombre: 'Kumis', descripcion: 'Leche fermentada a la manera tradicional. Suave, espeso y ligeramente ácido.', precio: 10000, presentacion: '1 litro', color: '#E9E2D0', colorTexto: '#23141F', imagen: 'assets/img/envasado.jpg', calificacion: 4.0 },
        { id: 4, slug: 'fresa', nombre: 'Yogurt de Fresa', descripcion: 'Fresas frescas picadas a mano. El favorito de la casa.', precio: 10000, presentacion: '1 litro', color: '#D42A3F', colorTexto: '#FFFFFF', imagen: 'assets/img/sabores-artesanales.jpg', calificacion: 4.0 },
        { id: 5, slug: 'arequipe', nombre: 'Yogurt con Arequipe', descripcion: 'Yogur natural con vetas de arequipe. Para los que prefieren algo más dulce.', precio: 10000, presentacion: '1 litro', color: '#B5803F', colorTexto: '#FFFFFF', imagen: null, calificacion: 4.0 },
        { id: 6, slug: 'mango', nombre: 'Yogurt de Mango', descripcion: 'Mango maduro en pulpa. Tropical, fresco y con mucho cuerpo.', precio: 10000, presentacion: '1 litro', color: '#F4B400', colorTexto: '#23141F', imagen: null, calificacion: 4.0 },
    ];

    let promise = null;

    O.catalog = {
        items: LOCAL.slice(),
        origen: 'local',

        /** Carga el catálogo una sola vez por página. */
        load() {
            if (!promise) {
                promise = O.api.productos()
                    .then(data => {
                        if (Array.isArray(data.productos) && data.productos.length) {
                            this.items = data.productos;
                            this.origen = 'api';
                        }
                        if (data.envio != null) O.config.envio = Number(data.envio);
                        if (data.whatsapp) O.config.whatsapp = String(data.whatsapp);
                    })
                    .catch(err => {
                        console.info('[Yogurt Ocad] Catálogo local en uso:', err.message);
                    })
                    .then(() => {
                        document.dispatchEvent(new CustomEvent('ocad:catalogo', { detail: this.items }));
                        return this.items;
                    });
            }
            return promise;
        },

        bySlug(slug) { return this.items.find(p => p.slug === slug) || null; },
        byId(id) { return this.items.find(p => Number(p.id) === Number(id)) || null; },

        imageUrl(p) {
            return p && p.imagen ? O.config.url(p.imagen) : null;
        },

        /** Variables CSS del sabor (+ imagen de fondo si tiene foto). */
        style(p, withImage = true) {
            const img = withImage ? this.imageUrl(p) : null;
            return `--sabor:${p.color};--tinta-sabor:${p.colorTexto}` +
                (img ? `;background-image:url('${encodeURI(img)}')` : '');
        },

        /** HTML del área visual: foto o "cucharada" de color con el nombre corto. */
        mediaHtml(p, { lazy = true } = {}) {
            const { esc } = O.utils;
            const img = this.imageUrl(p);
            if (img) {
                return `<img src="${esc(img)}" alt="${esc(p.nombre)}"${lazy ? ' loading="lazy"' : ''}>`;
            }
            return `<div class="cucharada" aria-hidden="true"><span>${esc(this.shortName(p))}</span></div>`;
        },

        shortName(p) {
            return p.nombre.replace(/^Yogurt\s+(de|con)\s+/i, '');
        },
    };
})(window.Ocad);
