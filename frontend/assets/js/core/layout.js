/* ==========================================================================
   Layout compartido: header, menú de sabores, menú móvil, panel del
   carrito, búsqueda, footer y botón de volver arriba.

   Uso en cada página:
     <div id="layout-header"></div>
     <script src=".../config.js"></script> ... <script src=".../layout.js"></script>
     ...
     <div id="layout-footer"></div>

   El header se pinta de inmediato (sin parpadeo); el resto al cargar el DOM.
   ========================================================================== */
(function (O) {
    'use strict';

    const { esc, money, plural } = O.utils;
    const C = O.config;
    const isHome = C.page === 'inicio';
    const isCart = C.page === 'carrito';

    O.layout = {
        /** Enlace a una sección de inicio desde cualquier página. */
        home(hash = '') {
            return isHome ? (hash || '#inicio') : C.url('index.html' + hash);
        },

        saborUrl(slug) {
            return C.url(`index.html?sabor=${encodeURIComponent(slug)}#sabores`);
        },

        openCart() {
            if (isCart) {
                document.getElementById('carrito')?.scrollIntoView({ behavior: 'smooth' });
                return;
            }
            const el = document.getElementById('cart-drawer');
            if (el) bootstrap.Offcanvas.getOrCreateInstance(el).show();
        },
    };

    const NAV = [
        { id: 'sabores', label: 'Sabores', href: O.layout.home('#sabores'), mega: true },
        { id: 'nosotros', label: 'Nosotros', href: O.layout.home('#nosotros') },
        { id: 'preparacion', label: 'Cómo lo hacemos', href: C.url('pages/preparacion.html'), page: 'preparacion' },
        { id: 'testimonios', label: 'Opiniones', href: O.layout.home('#testimonios') },
        { id: 'pedidos', label: 'Seguir pedido', href: O.layout.home('#pedidos') },
        { id: 'contacto', label: 'Contacto', href: O.layout.home('#contacto') },
    ];

    const waUrl = O.utils.whatsappUrl('¡Hola Yogurt Ocad! Quiero hacer una consulta.');

    /* ------------------------------------------------------------------ */
    /* Tema claro / oscuro                                                 */
    /* (el <head> de cada página lo aplica antes de pintar)                */
    /* ------------------------------------------------------------------ */
    const TEMA_KEY = 'ocad-tema';

    function temaBoton(t) {
        const oscuro = t === 'oscuro';
        return {
            icon: oscuro ? 'bi-sun' : 'bi-moon-stars',
            label: oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro',
        };
    }

    O.theme = {
        get() {
            return document.documentElement.getAttribute('data-theme') === 'oscuro' ? 'oscuro' : 'claro';
        },

        set(tema, guardar = true) {
            const d = document.documentElement;
            d.classList.add('tema-cambiando');
            d.setAttribute('data-theme', tema);
            d.setAttribute('data-bs-theme', tema === 'oscuro' ? 'dark' : 'light');
            if (guardar) {
                try { localStorage.setItem(TEMA_KEY, tema); } catch (e) { /* modo privado */ }
            }
            const meta = document.querySelector('meta[name="theme-color"]');
            if (meta) meta.content = tema === 'oscuro' ? '#13110F' : '#F7F2E9';

            const { icon, label } = temaBoton(tema);
            document.querySelectorAll('[data-theme-toggle]').forEach(b => {
                b.setAttribute('aria-label', label);
                b.title = label;
                b.querySelector('i').className = `bi ${icon}`;
            });
            setTimeout(() => d.classList.remove('tema-cambiando'), 400);
        },

        toggle() {
            this.set(this.get() === 'oscuro' ? 'claro' : 'oscuro');
        },
    };

    /* ------------------------------------------------------------------ */
    /* Header                                                              */
    /* ------------------------------------------------------------------ */
    function megaItems() {
        return O.catalog.items.map(p => `
            <a class="mega-sabor" href="${esc(isHome ? '#sabores' : O.layout.saborUrl(p.slug))}" data-sabor="${esc(p.slug)}">
                <span class="muestra" style="${O.catalog.style(p)}"></span>
                <span><strong>${esc(p.nombre)}</strong><small>${money(p.precio)} por ${esc(p.presentacion)}</small></span>
            </a>`).join('');
    }

    function headerHtml() {
        const links = NAV.map(n => {
            const current = n.page && n.page === C.page ? ' aria-current="page"' : '';
            if (n.mega) {
                return `
                <li class="has-mega">
                    <button type="button" class="nav-link-ocad" aria-expanded="false" aria-controls="mega-sabores">
                        ${n.label} <i class="bi bi-chevron-down" aria-hidden="true"></i>
                    </button>
                    <div class="mega" id="mega-sabores">
                        <div class="mega-grid">${megaItems()}</div>
                        <div class="mega-pie">
                            <span>Todos en presentación de 1 litro.</span>
                            <a href="${esc(n.href)}">Ver todos los sabores</a>
                        </div>
                    </div>
                </li>`;
            }
            return `<li><a class="nav-link-ocad" href="${esc(n.href)}" data-nav="${n.id}"${current}>${n.label}</a></li>`;
        }).join('');

        return `
        <a class="skip-link" href="#contenido">Saltar al contenido</a>
        <header class="site-header" id="site-header">
            <div class="topbar">
                <div class="container topbar-inner">
                    <span><i class="bi bi-clock" aria-hidden="true"></i> Pedidos ${esc(C.horario.charAt(0).toLowerCase() + C.horario.slice(1))}</span>
                    <a href="${esc(waUrl)}" target="_blank" rel="noopener"><i class="bi bi-whatsapp" aria-hidden="true"></i> Escríbenos al ${esc(C.telefonoVisible)}</a>
                </div>
            </div>
            <div class="mainbar">
                <div class="container mainbar-inner">
                    <a class="marca" href="${esc(O.layout.home('#inicio'))}" aria-label="Yogurt Ocad, ir al inicio">
                        <img src="${esc(C.url('assets/img/logo.png'))}" alt="" width="48" height="48">
                        <span>Yogurt Ocad</span>
                    </a>

                    <nav class="nav-principal" aria-label="Principal">
                        <ul>${links}</ul>
                    </nav>

                    <div class="header-acciones">
                        <button type="button" class="icon-btn tema-btn" data-theme-toggle aria-label="${temaBoton(O.theme.get()).label}" title="${temaBoton(O.theme.get()).label}">
                            <i class="bi ${temaBoton(O.theme.get()).icon}" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="icon-btn buscar-btn" data-open-search aria-label="Buscar sabores y páginas (Ctrl + K)">
                            <i class="bi bi-search" aria-hidden="true"></i><span>Buscar</span><kbd>Ctrl K</kbd>
                        </button>
                        <button type="button" class="icon-btn" data-open-cart aria-label="Ver carrito">
                            <i class="bi bi-bag" aria-hidden="true"></i>
                            <span class="cart-count" data-cart-count data-count="0">0</span>
                        </button>
                        ${isCart ? '' : `<a class="btn btn-primario btn-sm header-cta" href="${esc(C.url('pages/carrito.html'))}">Hacer pedido</a>`}
                        <button type="button" class="icon-btn menu-btn" data-bs-toggle="offcanvas" data-bs-target="#menu-movil" aria-controls="menu-movil" aria-label="Abrir menú">
                            <i class="bi bi-list" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>
            </div>
        </header>`;
    }

    /* ------------------------------------------------------------------ */
    /* Paneles y footer                                                    */
    /* ------------------------------------------------------------------ */
    function panelsHtml() {
        const mobileLinks = NAV.map(n => {
            const current = n.page && n.page === C.page ? ' aria-current="page"' : '';
            return `<li><a href="${esc(n.href)}"${current} data-bs-dismiss="offcanvas">${n.label}<i class="bi bi-arrow-right"></i></a></li>`;
        }).join('');

        const chips = O.catalog.items.map(p =>
            `<a class="chip-sabor" style="--sabor:${esc(p.color)}" href="${esc(isHome ? '#sabores' : O.layout.saborUrl(p.slug))}" data-sabor="${esc(p.slug)}">${esc(O.catalog.shortName(p))}</a>`
        ).join('');

        return `
        <div class="offcanvas offcanvas-end menu-movil" tabindex="-1" id="menu-movil" aria-labelledby="menu-movil-titulo">
            <div class="offcanvas-header">
                <h2 class="offcanvas-title" id="menu-movil-titulo">Menú</h2>
                <button type="button" class="btn-cerrar m-0" data-bs-dismiss="offcanvas" aria-label="Cerrar menú"><i class="bi bi-x-lg"></i></button>
            </div>
            <div class="offcanvas-body">
                <ul class="menu-movil-nav">${mobileLinks}</ul>
                <div>
                    <p class="fw-semibold mb-2">Sabores</p>
                    <div class="chips-sabores">${chips}</div>
                </div>
                <div class="mt-auto d-grid gap-2">
                    <a class="btn btn-primario btn-lg" href="${esc(C.url('pages/carrito.html'))}">Hacer pedido</a>
                    <a class="btn btn-whatsapp" href="${esc(waUrl)}" target="_blank" rel="noopener"><i class="bi bi-whatsapp"></i> ${esc(C.telefonoVisible)}</a>
                </div>
            </div>
        </div>

        <div class="offcanvas offcanvas-end" tabindex="-1" id="cart-drawer" aria-labelledby="cart-drawer-titulo">
            <div class="offcanvas-header">
                <h2 class="offcanvas-title" id="cart-drawer-titulo">Tu carrito</h2>
                <button type="button" class="btn-cerrar m-0" data-bs-dismiss="offcanvas" aria-label="Cerrar carrito"><i class="bi bi-x-lg"></i></button>
            </div>
            <div class="offcanvas-body" data-drawer-body></div>
            <div class="drawer-pie" data-drawer-pie></div>
        </div>

        <div class="modal fade modal-busqueda" id="modal-busqueda" tabindex="-1" aria-label="Buscar">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="busqueda-campo">
                        <i class="bi bi-search" aria-hidden="true"></i>
                        <input type="search" placeholder="Busca un sabor o una página" aria-label="Buscar" autocomplete="off">
                        <kbd>Esc</kbd>
                    </div>
                    <ul class="busqueda-resultados" role="listbox"></ul>
                </div>
            </div>
        </div>

        <button type="button" class="btn-subir" aria-label="Volver arriba">
            <svg class="btn-subir-anillo" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
                <circle class="pista" cx="28" cy="28" r="25"></circle>
                <circle class="progreso" cx="28" cy="28" r="25" pathLength="100"></circle>
            </svg>
            <span class="btn-subir-icono" aria-hidden="true"><i class="bi bi-arrow-up"></i><i class="bi bi-arrow-up"></i></span>
            <span class="btn-subir-texto">Subir</span>
        </button>
        <div class="toasts" id="toasts" aria-live="polite"></div>`;
    }

    function footerHtml() {
        const year = new Date().getFullYear();
        return `
        <footer class="site-footer">
            <div class="container">
                <div class="footer-cta">
                    <h2>¿Se te antojó? Arma tu pedido y te lo llevamos a casa.</h2>
                    <div class="d-flex flex-wrap gap-2">
                        <a class="btn btn-primario btn-lg" href="${esc(O.layout.home('#sabores'))}">Ver sabores</a>
                        <a class="btn btn-whatsapp btn-lg" href="${esc(waUrl)}" target="_blank" rel="noopener"><i class="bi bi-whatsapp"></i> WhatsApp</a>
                    </div>
                </div>

                <div class="footer-grid">
                    <div>
                        <div class="footer-marca">
                            <img src="${esc(C.url('assets/img/logo.png'))}" alt="" width="52" height="52">
                            <span>Yogurt Ocad</span>
                        </div>
                        <p>Yogures artesanales hechos con leche fresca y fruta de productores de la región.</p>
                        <div class="footer-redes">
                            <a href="${esc(C.redes.facebook)}" target="_blank" rel="noopener" aria-label="Facebook"><i class="bi bi-facebook"></i></a>
                            <a href="${esc(C.redes.instagram)}" target="_blank" rel="noopener" aria-label="Instagram"><i class="bi bi-instagram"></i></a>
                            <a href="${esc(waUrl)}" target="_blank" rel="noopener" aria-label="WhatsApp"><i class="bi bi-whatsapp"></i></a>
                        </div>
                    </div>
                    <div>
                        <h3>Tienda</h3>
                        <ul>
                            <li><a href="${esc(O.layout.home('#sabores'))}">Sabores</a></li>
                            <li><a href="${esc(C.url('pages/carrito.html'))}">Carrito y pago</a></li>
                            <li><a href="${esc(O.layout.home('#pedidos'))}">Seguir mi pedido</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3>Conócenos</h3>
                        <ul>
                            <li><a href="${esc(O.layout.home('#nosotros'))}">Nosotros</a></li>
                            <li><a href="${esc(C.url('pages/preparacion.html'))}">Cómo lo hacemos</a></li>
                            <li><a href="${esc(O.layout.home('#testimonios'))}">Opiniones</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3>Contacto</h3>
                        <ul>
                            <li><i class="bi bi-geo-alt"></i>${esc(C.direccion)}</li>
                            <li><i class="bi bi-whatsapp"></i><a href="${esc(waUrl)}" target="_blank" rel="noopener">${esc(C.telefonoVisible)}</a></li>
                            <li><i class="bi bi-envelope"></i><a href="mailto:${esc(C.correo)}">${esc(C.correo)}</a></li>
                            <li><i class="bi bi-clock"></i>${esc(C.horario)}</li>
                        </ul>
                    </div>
                </div>

                <div class="footer-base">
                    <span>&copy; ${year} Yogurt Ocad. Todos los derechos reservados.</span>
                    <span>Hecho a mano en Colombia</span>
                </div>
            </div>
        </footer>`;
    }

    /* ------------------------------------------------------------------ */
    /* Panel del carrito                                                   */
    /* ------------------------------------------------------------------ */
    function renderDrawer() {
        const body = document.querySelector('[data-drawer-body]');
        const pie = document.querySelector('[data-drawer-pie]');
        if (!body) return;

        const items = O.cart.items();
        const title = document.getElementById('cart-drawer-titulo');
        title.textContent = items.length ? `Tu carrito (${O.cart.count()})` : 'Tu carrito';

        if (!items.length) {
            body.innerHTML = `
                <div class="vacio">
                    <div class="vacio-icono"><i class="bi bi-bag"></i></div>
                    <h3>Tu carrito está vacío</h3>
                    <p>Elige un sabor y aparecerá aquí.</p>
                    <a class="btn btn-tinta" href="${esc(O.layout.home('#sabores'))}" data-bs-dismiss="offcanvas">Ver sabores</a>
                </div>`;
            pie.hidden = true;
            return;
        }

        body.innerHTML = `<ul class="mini-items">${items.map(i => {
            const p = O.catalog.byId(i.id) || { color: '#D42A3F', colorTexto: '#fff' };
            return `
            <li class="mini-item">
                <span class="muestra" style="${O.catalog.style(p)}"></span>
                <div>
                    <strong>${esc(i.nombre)}</strong>
                    <small>${money(i.precio)} c/u</small>
                    <div class="stepper" role="group" aria-label="Cantidad de ${esc(i.nombre)}">
                        <button type="button" data-qty="${i.id}" data-step="-1" aria-label="Quitar uno"><i class="bi ${i.cantidad > 1 ? 'bi-dash' : 'bi-trash3'}"></i></button>
                        <span>${i.cantidad}</span>
                        <button type="button" data-qty="${i.id}" data-step="1" aria-label="Agregar uno" ${i.cantidad >= O.cart.MAX ? 'disabled' : ''}><i class="bi bi-plus"></i></button>
                    </div>
                </div>
                <span class="precio-linea">${money(i.precio * i.cantidad)}</span>
            </li>`;
        }).join('')}</ul>`;

        pie.hidden = false;
        pie.innerHTML = `
            <div class="linea"><span>Subtotal</span><strong>${money(O.cart.subtotal())}</strong></div>
            <small class="texto-suave">El envío (${money(C.envio)}) se suma al pagar.</small>
            <a class="btn btn-primario btn-lg" href="${esc(C.url('pages/carrito.html'))}">Ir a pagar</a>
            <div class="drawer-acciones">
                <button type="button" class="btn btn-texto" data-bs-dismiss="offcanvas">Seguir comprando</button>
                <button type="button" class="btn btn-sm btn-vaciar" data-vaciar-carrito>
                    <i class="bi bi-trash3" aria-hidden="true"></i> Vaciar carrito
                </button>
            </div>`;
    }

    /** Pide confirmación y vacía el carrito. Si se llama desde el panel lateral, lo cierra primero
     *  (dos capas con foco atrapado a la vez no funcionan bien). */
    async function vaciarCarrito() {
        if (!O.cart.count()) return;

        const drawer = document.getElementById('cart-drawer');
        const panel = drawer && bootstrap.Offcanvas.getInstance(drawer);
        if (panel && drawer.classList.contains('show')) {
            await new Promise(resolve => {
                drawer.addEventListener('hidden.bs.offcanvas', resolve, { once: true });
                panel.hide();
            });
        }

        const ok = await O.ui.confirm({
            tone: 'peligro',
            icon: 'bi-trash3',
            title: '¿Vaciar el carrito?',
            text: `Se quitarán ${plural(O.cart.count(), 'producto', 'productos')}. Esta acción no se puede deshacer.`,
            confirmLabel: 'Vaciar carrito',
            cancelLabel: 'Conservar',
        });
        if (ok) {
            O.cart.clear();
            O.ui.toast('Vaciaste el carrito.', { tone: 'info', icon: 'bi-bag' });
        }
    }

    function renderCount(bump) {
        const n = O.cart.count();
        document.querySelectorAll('[data-cart-count]').forEach(el => {
            el.textContent = n > 99 ? '99+' : n;
            el.dataset.count = n;
            if (bump && !O.utils.prefersReducedMotion()) {
                el.classList.remove('rebote');
                void el.offsetWidth;
                el.classList.add('rebote');
            }
        });
        const btn = document.querySelector('[data-open-cart]');
        if (btn) btn.setAttribute('aria-label', `Ver carrito, ${plural(n, 'producto', 'productos')}`);
    }

    /* ------------------------------------------------------------------ */
    /* Comportamiento                                                      */
    /* ------------------------------------------------------------------ */
    function initMega() {
        const li = document.querySelector('.has-mega');
        if (!li) return;
        const btn = li.querySelector('button');
        let timer;

        const open = () => { clearTimeout(timer); li.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); };
        const close = () => { li.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); };

        btn.addEventListener('click', () => (li.classList.contains('is-open') ? close() : open()));

        if (window.matchMedia('(hover: hover)').matches) {
            li.addEventListener('mouseenter', open);
            li.addEventListener('mouseleave', () => { timer = setTimeout(close, 180); });
        }

        document.addEventListener('click', e => { if (!li.contains(e.target)) close(); });
        li.addEventListener('keydown', e => {
            if (e.key === 'Escape') { close(); btn.focus(); }
        });
        li.addEventListener('focusout', e => { if (!li.contains(e.relatedTarget)) close(); });
        li.addEventListener('click', e => { if (e.target.closest('.mega-sabor')) close(); });
    }

    function initSaborLinks() {
        // En inicio, los enlaces de sabor abren la ficha en lugar de recargar
        document.addEventListener('click', e => {
            const link = e.target.closest('[data-sabor]');
            if (!link || !isHome) return;
            e.preventDefault();
            const p = O.catalog.bySlug(link.dataset.sabor);
            const drawer = link.closest('.offcanvas');
            if (drawer) {
                bootstrap.Offcanvas.getInstance(drawer)?.hide();
                drawer.addEventListener('hidden.bs.offcanvas', () => O.ui.product(p), { once: true });
            } else {
                O.ui.product(p);
            }
        });
    }

    function initScroll() {
        const header = document.getElementById('site-header');
        const up = document.querySelector('.btn-subir');
        let frame = null;
        const onScroll = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = null;
                const y = window.scrollY;
                const max = document.documentElement.scrollHeight - window.innerHeight;
                header.classList.toggle('is-compact', y > 24);
                if (up) {
                    up.classList.toggle('is-visible', y > 500);
                    // Anillo de progreso: cuánto de la página se ha recorrido (0–100)
                    const pct = max > 0 ? Math.min(100, Math.round((y / max) * 100)) : 0;
                    up.style.setProperty('--progreso', pct);
                    up.classList.toggle('al-final', pct >= 99);
                    up.setAttribute('aria-label', `Volver arriba (has recorrido el ${pct} % de la página)`);
                }
            });
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        onScroll();
        up?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }

    function initActiveSection() {
        if (!isHome || !('IntersectionObserver' in window)) return;
        const map = {
            sabores: document.querySelector('.has-mega > button'),
            ...Object.fromEntries([...document.querySelectorAll('[data-nav]')].map(a => [a.dataset.nav, a])),
        };
        const sections = Object.keys(map).map(id => document.getElementById(id)).filter(Boolean);

        const io = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                Object.entries(map).forEach(([id, link]) => {
                    if (!link) return;
                    const on = id === entry.target.id;
                    link.classList.toggle('is-active', on);
                });
            });
        }, { rootMargin: '-40% 0px -55% 0px' });
        sections.forEach(s => io.observe(s));
    }

    function initCart() {
        document.addEventListener('click', e => {
            if (e.target.closest('[data-open-cart]')) { e.preventDefault(); O.layout.openCart(); }
            if (e.target.closest('[data-open-search]')) { e.preventDefault(); O.ui.search(); }
            if (e.target.closest('[data-theme-toggle]')) O.theme.toggle();

            if (e.target.closest('[data-vaciar-carrito]')) vaciarCarrito();

            const step = e.target.closest('[data-qty]');
            if (step) {
                const item = O.cart.items().find(i => i.id === Number(step.dataset.qty));
                if (item) O.cart.setQty(item.id, item.cantidad + Number(step.dataset.step));
            }
        });

        document.addEventListener('ocad:carrito', e => {
            renderCount(e.detail.accion === 'agregar');
            renderDrawer();
        });

        document.addEventListener('ocad:catalogo', () => {
            O.cart.sync(O.catalog.items);
            const grid = document.querySelector('.mega-grid');
            if (grid) grid.innerHTML = megaItems();
            renderDrawer();
        });

        renderCount(false);
        renderDrawer();
    }

    /* ------------------------------------------------------------------ */
    /* Montaje                                                             */
    /* ------------------------------------------------------------------ */
    const headerSlot = document.getElementById('layout-header');
    if (headerSlot) headerSlot.outerHTML = headerHtml();

    document.addEventListener('DOMContentLoaded', () => {
        const footerSlot = document.getElementById('layout-footer');
        if (footerSlot) footerSlot.outerHTML = footerHtml();
        document.body.insertAdjacentHTML('beforeend', panelsHtml());

        // Si la persona no eligió un tema, se sigue el del sistema
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
            let elegido = null;
            try { elegido = localStorage.getItem(TEMA_KEY); } catch (err) { /* sin acceso */ }
            if (!elegido) O.theme.set(e.matches ? 'oscuro' : 'claro', false);
        });

        initMega();
        initSaborLinks();
        initScroll();
        initActiveSection();
        initCart();
        O.ui.initSearch();
        O.catalog.load();
    });
})(window.Ocad);
