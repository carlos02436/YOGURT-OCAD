/* ==========================================================================
   Interfaz: diálogos, avisos (toasts), ficha de producto y búsqueda.
   Reemplaza alert() y confirm() con modales accesibles de Bootstrap.
   ========================================================================== */
(function (O) {
    'use strict';

    const { esc, money, stars, normalize } = O.utils;

    const ICONOS = {
        exito: 'bi-check-lg',
        peligro: 'bi-exclamation-octagon',
        aviso: 'bi-exclamation-triangle',
        info: 'bi-info-lg',
    };

    /** Crea un modal temporal, lo muestra y lo elimina al cerrarse. */
    function mountModal(html, { className = '', size = '', centered = true, scrollable = true, labelId } = {}) {
        const el = document.createElement('div');
        el.className = `modal fade ${className}`;
        el.tabIndex = -1;
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('role', 'dialog');
        if (labelId) el.setAttribute('aria-labelledby', labelId);
        el.innerHTML = `
            <div class="modal-dialog ${size} ${centered ? 'modal-dialog-centered' : ''} ${scrollable ? 'modal-dialog-scrollable' : ''}">
                <div class="modal-content">${html}</div>
            </div>`;
        document.body.appendChild(el);
        const modal = new bootstrap.Modal(el);
        el.addEventListener('hidden.bs.modal', () => {
            modal.dispose();
            el.remove();
        });
        return { el, modal };
    }

    let uid = 0;

    O.ui = {
        /**
         * Diálogo con icono, título, contenido y acciones.
         * Devuelve una promesa con el "value" de la acción elegida (o null si se cierra).
         */
        dialog({ tone = 'info', icon, title, html = '', actions = [{ label: 'Entendido', value: true, variant: 'btn-tinta' }], size = '' }) {
            return new Promise(resolve => {
                const labelId = `dlg-${++uid}`;
                const { el, modal } = mountModal(`
                    <div class="modal-body">
                        <button type="button" class="btn-cerrar position-absolute top-0 end-0 m-3" data-bs-dismiss="modal" aria-label="Cerrar">
                            <i class="bi bi-x-lg"></i>
                        </button>
                        <div class="dialogo-icono tono-${tone}"><i class="bi ${icon || ICONOS[tone]}"></i></div>
                        <h2 id="${labelId}">${esc(title)}</h2>
                        ${html}
                    </div>
                    <div class="modal-footer">
                        ${actions.map((a, i) => a.href
                            ? `<a class="btn ${a.variant || 'btn-linea'}" href="${esc(a.href)}" ${a.external ? 'target="_blank" rel="noopener"' : ''} data-index="${i}">${a.icon ? `<i class="bi ${a.icon}"></i>` : ''}${esc(a.label)}</a>`
                            : `<button type="button" class="btn ${a.variant || 'btn-linea'}" data-index="${i}">${a.icon ? `<i class="bi ${a.icon}"></i>` : ''}${esc(a.label)}</button>`
                        ).join('')}
                    </div>`, { className: 'dialogo', size, labelId });

                let result = null;
                el.querySelectorAll('[data-index]').forEach(btn => {
                    btn.addEventListener('click', e => {
                        const action = actions[Number(btn.dataset.index)];
                        if (action.onClick) action.onClick(e);
                        if (action.keepOpen) return;
                        result = action.value ?? true;
                        modal.hide();
                    });
                });
                el.addEventListener('hidden.bs.modal', () => resolve(result));
                el.addEventListener('shown.bs.modal', () => {
                    const primary = el.querySelector('.modal-footer [data-index]:last-child');
                    if (primary) primary.focus();
                });
                modal.show();
            });
        },

        /** Confirmación de una acción. Resuelve true/false. */
        async confirm({ title, text = '', confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', tone = 'aviso', icon }) {
            const value = await this.dialog({
                tone,
                icon,
                title,
                html: text ? `<p>${esc(text)}</p>` : '',
                actions: [
                    { label: cancelLabel, value: false, variant: 'btn-linea' },
                    { label: confirmLabel, value: true, variant: tone === 'peligro' ? 'btn-primario' : 'btn-tinta' },
                ],
            });
            return value === true;
        },

        /** Aviso breve. action: { label, onClick } o { label, href } */
        toast(text, { tone = 'exito', icon, action, duration = 4200 } = {}) {
            let root = document.getElementById('toasts');
            if (!root) {
                root = document.createElement('div');
                root.id = 'toasts';
                root.className = 'toasts';
                root.setAttribute('aria-live', 'polite');
                document.body.appendChild(root);
            }

            const t = document.createElement('div');
            t.className = `toast-ocad tono-${tone}`;
            t.setAttribute('role', 'status');
            t.innerHTML = `
                <i class="bi ${icon || (tone === 'exito' ? 'bi-check-circle-fill' : 'bi-exclamation-circle-fill')} icono" aria-hidden="true"></i>
                <div class="texto">${esc(text)}</div>
                ${action ? (action.href
                    ? `<a class="accion" href="${esc(action.href)}">${esc(action.label)}</a>`
                    : `<button type="button" class="accion">${esc(action.label)}</button>`) : ''}`;
            root.appendChild(t);

            const close = () => {
                t.classList.add('saliendo');
                setTimeout(() => t.remove(), 300);
            };

            const btn = t.querySelector('button.accion');
            if (btn) btn.addEventListener('click', () => { action.onClick(); close(); });

            let timer = setTimeout(close, duration);
            t.addEventListener('mouseenter', () => clearTimeout(timer));
            t.addEventListener('mouseleave', () => { timer = setTimeout(close, 1800); });

            // Máximo 3 avisos a la vez
            while (root.children.length > 3) root.firstElementChild.remove();
        },

        /** Añade al carrito. La confirmación visual es el contador del header
         *  (rebota) y el botón "Añadido" de la tarjeta; sin aviso emergente. */
        addToCart(producto, cantidad = 1, origen = null) {
            O.cart.add(producto, cantidad);
            if (origen) this.flyToCart(origen, producto);
        },

        /** Animación: una burbuja del sabor vuela desde el botón hasta el carrito del header. */
        flyToCart(origen, producto) {
            const destino = document.querySelector('[data-open-cart]');
            if (!origen || !destino || O.utils.prefersReducedMotion() || !origen.animate) return;

            const a = origen.getBoundingClientRect();
            const b = destino.getBoundingClientRect();
            if (!a.width || !b.width) return;

            const size = 46;
            const x0 = a.left + a.width / 2 - size / 2;
            const y0 = a.top + a.height / 2 - size / 2;
            const dx = b.left + b.width / 2 - size / 2 - x0;
            const dy = b.top + b.height / 2 - size / 2 - y0;

            const bubble = document.createElement('div');
            bubble.className = 'vuelo-carrito';
            bubble.setAttribute('aria-hidden', 'true');
            bubble.style.cssText = O.catalog.style(producto) + `;left:${x0}px;top:${y0}px;width:${size}px;height:${size}px`;
            document.body.appendChild(bubble);

            // Trayectoria en arco: sube primero y luego cae sobre el carrito
            const anim = bubble.animate([
                { transform: 'translate(0, 0) scale(.6)', opacity: 0 },
                { transform: `translate(${dx * 0.15}px, ${dy * 0.15 - 60}px) scale(1.1)`, opacity: 1, offset: 0.2 },
                { transform: `translate(${dx * 0.6}px, ${dy * 0.6 - 90}px) scale(.85)`, opacity: 1, offset: 0.6 },
                { transform: `translate(${dx}px, ${dy}px) scale(.3)`, opacity: .4 },
            ], { duration: 750, easing: 'cubic-bezier(.45, 0, .25, 1)' });

            anim.onfinish = () => {
                bubble.remove();
                destino.classList.remove('recibe');
                void destino.offsetWidth;
                destino.classList.add('recibe');
            };
        },

        /** Ficha de producto con selector de cantidad. */
        product(p) {
            if (!p) return;
            const labelId = `prod-${p.slug}`;
            const { el, modal } = mountModal(`
                <div class="producto-visual" style="${O.catalog.style(p, false)}">
                    ${O.catalog.mediaHtml(p, { lazy: false })}
                </div>
                <div class="producto-info position-relative">
                    <button type="button" class="btn-cerrar" data-bs-dismiss="modal" aria-label="Cerrar"><i class="bi bi-x-lg"></i></button>
                    <h2 id="${labelId}">${esc(p.nombre)}</h2>
                    <div class="calificacion" aria-label="${p.calificacion} de 5 estrellas">${stars(p.calificacion)}<span>${Number(p.calificacion).toFixed(1)}</span></div>
                    <p class="descripcion">${esc(p.descripcion)}</p>
                    <dl class="ficha">
                        <div><dt>Presentación</dt><dd>${esc(p.presentacion)}</dd></div>
                        <div><dt>Elaboración</dt><dd>Artesanal, en lotes pequeños</dd></div>
                        <div><dt>Conservantes</dt><dd>Ninguno</dd></div>
                        <div><dt>Conservación</dt><dd>Siempre refrigerado</dd></div>
                    </dl>
                    <div class="precio">${money(p.precio)}<small>COP por ${esc(p.presentacion)}</small></div>
                    <div class="comprar">
                        <div class="stepper stepper-lg" role="group" aria-label="Cantidad">
                            <button type="button" data-step="-1" aria-label="Quitar uno"><i class="bi bi-dash-lg"></i></button>
                            <output aria-live="polite">1</output>
                            <button type="button" data-step="1" aria-label="Agregar uno"><i class="bi bi-plus-lg"></i></button>
                        </div>
                        <button type="button" class="btn btn-primario btn-lg" data-add>
                            <i class="bi bi-bag-plus"></i> Añadir <span data-total>${money(p.precio)}</span>
                        </button>
                    </div>
                </div>`, { className: 'modal-producto', size: 'modal-lg', scrollable: false, labelId });

            let qty = 1;
            const out = el.querySelector('output');
            const total = el.querySelector('[data-total]');
            const minus = el.querySelector('[data-step="-1"]');
            const update = () => {
                out.textContent = qty;
                total.textContent = money(p.precio * qty);
                minus.disabled = qty <= 1;
            };
            update();

            el.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
                qty = Math.min(O.cart.MAX, Math.max(1, qty + Number(b.dataset.step)));
                update();
            }));

            el.querySelector('[data-add]').addEventListener('click', e => {
                this.addToCart(p, qty, e.currentTarget);
                modal.hide();
            });

            modal.show();
        },

        /** Abre la búsqueda (Ctrl + K). */
        search() {
            const el = document.getElementById('modal-busqueda');
            if (!el) return;
            bootstrap.Modal.getOrCreateInstance(el).show();
        },
    };

    /* ---------- Búsqueda: resultados y teclado ---------- */
    const PAGINAS = () => [
        { titulo: 'Nuestros sabores', texto: 'Todos los productos', icon: 'bi-grid', href: O.layout.home('#sabores') },
        { titulo: 'Cómo lo hacemos', texto: 'Preparación paso a paso y beneficios', icon: 'bi-list-ol', href: O.config.url('pages/preparacion.html') },
        { titulo: 'Seguir mi pedido', texto: 'Consulta el estado con tu código', icon: 'bi-truck', href: O.layout.home('#pedidos') },
        { titulo: 'Carrito y pago', texto: 'Revisa tu pedido y págalo', icon: 'bi-bag', href: O.config.url('pages/carrito.html') },
        { titulo: 'Contacto y ubicación', texto: 'Dirección, horario y redes', icon: 'bi-geo-alt', href: O.layout.home('#contacto') },
    ];

    O.ui.initSearch = function () {
        const el = document.getElementById('modal-busqueda');
        if (!el) return;
        const input = el.querySelector('input');
        const list = el.querySelector('.busqueda-resultados');
        let active = 0;

        function render() {
            const q = normalize(input.value.trim());
            const productos = O.catalog.items.filter(p =>
                !q || normalize(`${p.nombre} ${p.descripcion}`).includes(q));
            const paginas = PAGINAS().filter(p => !q || normalize(`${p.titulo} ${p.texto}`).includes(q));

            if (!productos.length && !paginas.length) {
                list.innerHTML = `<li class="busqueda-vacia">No encontramos “${esc(input.value)}”. Prueba con un sabor, por ejemplo “fresa” o “kumis”.</li>`;
                return;
            }

            list.innerHTML =
                (productos.length ? `<li class="grupo">Sabores</li>` + productos.map(p => `
                    <li><button type="button" class="resultado" data-slug="${esc(p.slug)}">
                        <span class="muestra" style="${O.catalog.style(p)}"></span>
                        <span><strong>${esc(p.nombre)}</strong><small>${money(p.precio)} por ${esc(p.presentacion)}</small></span>
                        <i class="bi bi-arrow-return-left ir" aria-hidden="true"></i>
                    </button></li>`).join('') : '') +
                (paginas.length ? `<li class="grupo">Páginas</li>` + paginas.map(p => `
                    <li><a class="resultado" href="${esc(p.href)}">
                        <span class="muestra"><i class="bi ${p.icon}"></i></span>
                        <span><strong>${esc(p.titulo)}</strong><small>${esc(p.texto)}</small></span>
                        <i class="bi bi-arrow-return-left ir" aria-hidden="true"></i>
                    </a></li>`).join('') : '');

            active = 0;
            highlight();
        }

        function results() { return [...list.querySelectorAll('.resultado')]; }

        function highlight() {
            results().forEach((r, i) => r.classList.toggle('is-active', i === active));
            const current = results()[active];
            if (current) current.scrollIntoView({ block: 'nearest' });
        }

        function choose(r) {
            if (!r) return;
            if (r.dataset.slug) {
                const p = O.catalog.bySlug(r.dataset.slug);
                bootstrap.Modal.getInstance(el).hide();
                el.addEventListener('hidden.bs.modal', () => O.ui.product(p), { once: true });
            } else {
                bootstrap.Modal.getInstance(el).hide();
                window.location.href = r.getAttribute('href');
            }
        }

        input.addEventListener('input', render);
        input.addEventListener('keydown', e => {
            const all = results();
            if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % all.length; highlight(); }
            if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + all.length) % all.length; highlight(); }
            if (e.key === 'Enter') { e.preventDefault(); choose(all[active]); }
        });
        list.addEventListener('click', e => {
            const r = e.target.closest('.resultado');
            if (r) { e.preventDefault(); choose(r); }
        });

        el.addEventListener('show.bs.modal', () => { input.value = ''; render(); });
        el.addEventListener('shown.bs.modal', () => input.focus());

        document.addEventListener('keydown', e => {
            const typing = /input|textarea|select/i.test(document.activeElement.tagName);
            if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
                e.preventDefault();
                O.ui.search();
            }
        });
    };
})(window.Ocad);
