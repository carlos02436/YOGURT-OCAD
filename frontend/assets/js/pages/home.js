/* ==========================================================================
   Página de inicio: catálogo de sabores y seguimiento de pedidos
   ========================================================================== */
(function (O) {
    'use strict';

    const { esc, money } = O.utils;

    /* ---------- Catálogo ---------- */
    function skeleton(n = 6) {
        return Array.from({ length: n }, () => `
            <article class="producto cargando" aria-hidden="true">
                <div class="producto-media"></div>
                <div class="producto-cuerpo">
                    <div class="linea-falsa" style="width:60%;height:22px"></div>
                    <div class="linea-falsa" style="width:90%"></div>
                    <div class="linea-falsa" style="width:75%"></div>
                </div>
            </article>`).join('');
    }

    function card(p) {
        const rating = Number(p.calificacion).toFixed(1);
        return `
            <article class="producto" style="${O.catalog.style(p, false)}" data-tilt="6">
                <button type="button" class="producto-media" data-depth="20" data-ver="${esc(p.slug)}"
                    aria-label="Ver detalle de ${esc(p.nombre)}">
                    ${O.catalog.mediaHtml(p)}
                    <span class="etiqueta">${esc(p.presentacion)}</span>
                    <span class="ver"><i class="bi bi-arrows-angle-expand" aria-hidden="true"></i> Ver detalle</span>
                </button>
                <div class="producto-cuerpo">
                    <div class="producto-titulo">
                        <h3>${esc(p.nombre)}</h3>
                        <span class="calificacion" aria-label="Calificación ${rating} de 5">
                            <i class="bi bi-star-fill" aria-hidden="true"></i>${rating}
                        </span>
                    </div>
                    <p>${esc(p.descripcion)}</p>
                    <div class="producto-pie">
                        <div class="precio">${money(p.precio)}<small>por litro</small></div>
                        <button type="button" class="btn btn-primario btn-sm btn-agregar" data-agregar="${esc(p.slug)}"
                            aria-label="Añadir ${esc(p.nombre)} al carrito">
                            <i class="bi bi-bag-plus" aria-hidden="true"></i> Añadir
                        </button>
                    </div>
                </div>
            </article>`;
    }

    function renderGrid(grid) {
        grid.innerHTML = O.catalog.items.map(card).join('');
        grid.setAttribute('aria-busy', 'false');
        O.effects.refresh(grid);
    }

    function initCatalog() {
        const grid = document.getElementById('productos-grid');
        if (!grid) return;
        grid.innerHTML = skeleton();

        O.catalog.load().then(() => {
            renderGrid(grid);

            // ?sabor=slug abre la ficha (enlaces del menú desde otras páginas)
            const slug = new URLSearchParams(location.search).get('sabor');
            const p = slug && O.catalog.bySlug(slug);
            if (p) {
                O.ui.product(p);
                history.replaceState(null, '', location.pathname + '#sabores');
            }
        });

        grid.addEventListener('click', e => {
            const ver = e.target.closest('[data-ver]');
            if (ver) return O.ui.product(O.catalog.bySlug(ver.dataset.ver));

            const add = e.target.closest('[data-agregar]');
            if (add) {
                const p = O.catalog.bySlug(add.dataset.agregar);
                O.ui.addToCart(p, 1, add);
                add.classList.remove('agregado');
                void add.offsetWidth; // reinicia la animación si se pulsa seguido
                add.classList.add('agregado');
                add.innerHTML = '<i class="bi bi-check2" aria-hidden="true"></i> Añadido';
                clearTimeout(add._t);
                add._t = setTimeout(() => {
                    add.classList.remove('agregado');
                    add.innerHTML = '<i class="bi bi-bag-plus" aria-hidden="true"></i> Añadir';
                }, 1600);
            }
        });
    }

    /* ---------- Seguimiento de pedido ---------- */
    const ESTADOS = [
        ['pendiente', 'Recibido'],
        ['confirmado', 'Confirmado'],
        ['en_preparacion', 'En preparación'],
        ['en_camino', 'En camino'],
        ['entregado', 'Entregado'],
    ];

    function estadoHtml(pedido) {
        if (pedido.estado === 'cancelado') {
            return '<p>Este pedido fue cancelado. Si crees que es un error, escríbenos por WhatsApp.</p>';
        }
        const idx = ESTADOS.findIndex(([k]) => k === pedido.estado);
        return `<ol class="estado-linea">${ESTADOS.map(([, label], i) =>
            `<li class="${i < idx ? 'hecho' : ''} ${i === idx ? 'hecho actual' : ''}">${label}</li>`).join('')}</ol>`;
    }

    function initTracking() {
        const form = document.getElementById('form-seguimiento');
        if (!form) return;
        const input = form.querySelector('input');
        const btn = form.querySelector('button');

        input.addEventListener('input', () => {
            input.value = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
            input.classList.remove('is-invalid');
        });

        form.addEventListener('submit', async e => {
            e.preventDefault();
            let codigo = input.value.trim();
            if (/^[A-Z0-9]{6}$/.test(codigo)) codigo = 'OC-' + codigo;

            if (!/^OC-[A-Z0-9]{6}$/.test(codigo)) {
                input.classList.add('is-invalid');
                O.ui.toast('El código tiene el formato OC- seguido de 6 letras o números.', { tone: 'peligro' });
                input.focus();
                return;
            }

            btn.classList.add('is-loading');
            try {
                const pedido = await O.api.seguimiento(codigo);
                const fecha = new Date(pedido.creadoEn.replace(' ', 'T')).toLocaleDateString('es-CO', {
                    day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit',
                });
                await O.ui.dialog({
                    tone: pedido.estado === 'cancelado' ? 'peligro' : 'info',
                    icon: 'bi-truck',
                    title: `Pedido ${pedido.codigo}`,
                    html: `
                        <p>Hola ${esc(pedido.cliente)}, este es el estado de tu pedido del ${esc(fecha)}.</p>
                        ${estadoHtml(pedido)}
                        <div class="resumen-bloque text-start">
                            <ul class="resumen-lista">
                                ${pedido.items.map(i => `<li><span>${esc(i.nombre)} <span class="cant">× ${i.cantidad}</span></span><span>${money(i.subtotal)}</span></li>`).join('')}
                            </ul>
                            <div class="total-linea"><span>Total</span><strong>${money(pedido.total)}</strong></div>
                        </div>`,
                    actions: [
                        { label: 'Preguntar por WhatsApp', variant: 'btn-linea', icon: 'bi-whatsapp', external: true,
                          href: O.utils.whatsappUrl(`Hola, quiero saber de mi pedido ${pedido.codigo}.`) },
                        { label: 'Listo', value: true, variant: 'btn-tinta' },
                    ],
                });
            } catch (err) {
                O.ui.dialog({
                    tone: err.status === 404 ? 'aviso' : 'peligro',
                    title: err.status === 404 ? 'No encontramos ese pedido' : 'No pudimos consultar el pedido',
                    html: `<p>${esc(err.message)}</p>`,
                    actions: [
                        { label: 'Escribir por WhatsApp', variant: 'btn-linea', icon: 'bi-whatsapp', external: true,
                          href: O.utils.whatsappUrl(`Hola, quiero saber de mi pedido ${codigo}.`) },
                        { label: 'Intentar de nuevo', value: true, variant: 'btn-tinta' },
                    ],
                });
            } finally {
                btn.classList.remove('is-loading');
            }
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        initCatalog();
        initTracking();
    });
})(window.Ocad);
