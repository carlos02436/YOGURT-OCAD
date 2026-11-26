/* ==========================================================================
   Carrito y pago
   Flujo: productos → datos de entrega → método de pago → resumen (modal)
          → registro en MySQL (API) → código de pedido → WhatsApp
   ========================================================================== */
(function (O) {
    'use strict';

    const { esc, money, plural, qs, qsa } = O.utils;
    const DATOS_KEY = 'ocad-entrega';

    const METODOS = {
        efectivo: { nombre: 'Efectivo contra entrega', detalle: 'Pagas cuando recibas el pedido. Si puedes, ten el valor exacto.' },
        nequi: { nombre: 'Nequi', detalle: () => `Transfiere a Nequi <strong>${esc(O.config.telefonoVisible)}</strong> y envíanos el comprobante por WhatsApp.` },
        daviplata: { nombre: 'Daviplata', detalle: () => `Transfiere a Daviplata <strong>${esc(O.config.telefonoVisible)}</strong> y envíanos el comprobante por WhatsApp.` },
        tarjeta: { nombre: 'Tarjeta débito o crédito', detalle: 'Al confirmar te escribimos por WhatsApp para indicarte cómo pagar con tarjeta.' },
    };

    let el = {};

    /* ---------- Render ---------- */
    function render() {
        const items = O.cart.items();
        el.vacio.hidden = items.length > 0;
        el.checkout.hidden = items.length === 0;
        if (!items.length) return;

        el.items.innerHTML = items.map(i => {
            const p = O.catalog.byId(i.id) || { color: '#D42A3F', colorTexto: '#FFFFFF', nombre: i.nombre };
            const img = O.catalog.imageUrl(p);
            return `
            <li class="item" data-id="${i.id}">
                <span class="muestra" style="${O.catalog.style(p)}">${img ? '' : esc(O.catalog.shortName(p).charAt(0))}</span>
                <div>
                    <h3>${esc(i.nombre)}</h3>
                    <div class="detalle">${money(i.precio)} por ${esc(p.presentacion || '1 litro')}</div>
                    <div class="controles">
                        <div class="stepper" role="group" aria-label="Cantidad de ${esc(i.nombre)}">
                            <button type="button" data-step="-1" aria-label="Quitar uno" ${i.cantidad <= 1 ? 'disabled' : ''}><i class="bi bi-dash"></i></button>
                            <span aria-live="polite">${i.cantidad}</span>
                            <button type="button" data-step="1" aria-label="Agregar uno" ${i.cantidad >= O.cart.MAX ? 'disabled' : ''}><i class="bi bi-plus"></i></button>
                        </div>
                        <button type="button" class="quitar" data-quitar><i class="bi bi-trash3"></i> Quitar</button>
                    </div>
                </div>
                <div class="total-item">${money(i.precio * i.cantidad)}</div>
            </li>`;
        }).join('');

        renderSugerencias(items);
        renderResumen();
        updateSteps();
    }

    function renderSugerencias(items) {
        const enCarrito = new Set(items.map(i => i.id));
        const sugeridos = O.catalog.items.filter(p => !enCarrito.has(Number(p.id))).slice(0, 4);
        el.sugerenciasBloque.hidden = sugeridos.length === 0;
        el.sugerencias.innerHTML = sugeridos.map(p => `
            <button type="button" class="sugerencia" data-sugerencia="${esc(p.slug)}" aria-label="Añadir ${esc(p.nombre)}">
                <span class="muestra" style="${O.catalog.style(p)}">${p.imagen ? '' : esc(O.catalog.shortName(p))}</span>
                <strong>${esc(p.nombre)}</strong>
                <small>${money(p.precio)} <i class="bi bi-plus-circle-fill"></i></small>
            </button>`).join('');
    }

    function totales() {
        const subtotal = O.cart.subtotal();
        const envio = O.config.envio;
        return { subtotal, envio, total: subtotal + envio, cantidad: O.cart.count() };
    }

    function renderResumen() {
        const t = totales();
        el.resumenCantidad.textContent = plural(t.cantidad, 'producto', 'productos');
        el.subtotal.textContent = money(t.subtotal);
        el.envio.textContent = money(t.envio);
        el.total.textContent = money(t.total);
            }

    /* ---------- Formulario ---------- */
    function campos() {
        return ['nombre', 'telefono', 'direccion'].map(id => document.getElementById(id));
    }

    function metodo() {
        return qs('input[name="metodoPago"]:checked', el.form)?.value || null;
    }

    function updateSteps() {
        const entregaOk = campos().every(c => c.checkValidity());
        const pagoOk = Boolean(metodo());
        const estados = {
            productos: 'hecho',
            entrega: entregaOk ? 'hecho' : 'actual',
            pago: pagoOk ? 'hecho' : (entregaOk ? 'actual' : ''),
        };
        qsa('li[data-paso]', el.checkout).forEach(li => {
            li.className = estados[li.dataset.paso] || '';
        });
    }

    function renderDetallePago() {
        const m = metodo();
        el.errorPago.hidden = true;
        el.metodos.classList.remove('is-invalid');
        if (!m) { el.detallePago.hidden = true; return; }
        const d = METODOS[m].detalle;
        el.detallePago.innerHTML = `<i class="bi bi-info-circle"></i><div>${typeof d === 'function' ? d() : esc(d)}</div>`;
        el.detallePago.hidden = false;
    }

    function guardarDatos() {
        const data = Object.fromEntries(['nombre', 'telefono', 'direccion', 'notas']
            .map(id => [id, document.getElementById(id).value]));
        data.metodoPago = metodo();
        localStorage.setItem(DATOS_KEY, JSON.stringify(data));
    }

    function cargarDatos() {
        try {
            const data = JSON.parse(localStorage.getItem(DATOS_KEY)) || {};
            ['nombre', 'telefono', 'direccion', 'notas'].forEach(id => {
                if (data[id]) document.getElementById(id).value = data[id];
            });
            if (data.metodoPago) {
                const radio = document.getElementById('pago-' + data.metodoPago);
                if (radio) radio.checked = true;
            }
        } catch (e) { /* datos dañados: se ignoran */ }
    }

    function validar() {
        let primero = null;
        campos().forEach(c => {
            const ok = c.checkValidity() && (c.id !== 'telefono' || c.value.replace(/\D/g, '').length >= 7);
            c.classList.toggle('is-invalid', !ok);
            if (!ok && !primero) primero = c;
        });
        if (!metodo()) {
            el.errorPago.hidden = false;
            el.metodos.classList.add('is-invalid');
            if (!primero) primero = qs('input[name="metodoPago"]', el.form);
        }
        if (primero) {
            primero.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => primero.focus({ preventScroll: true }), 350);
            O.ui.toast('Faltan datos para completar el pedido. Revisa los campos marcados.', { tone: 'peligro' });
        }
        return !primero;
    }

    function datosPedido() {
        return {
            nombre: el.form.nombre.value.trim(),
            telefono: el.form.telefono.value.replace(/\D/g, ''),
            direccion: el.form.direccion.value.trim(),
            notas: el.form.notas.value.trim(),
            metodoPago: metodo(),
            items: O.cart.items().map(i => ({ id: i.id, cantidad: i.cantidad })),
        };
    }

    /* ---------- Mensaje de WhatsApp ---------- */
    function mensajeWhatsApp(datos, items, t, codigo) {
        const lineas = [
            '¡Hola Yogurt Ocad! Quiero hacer un pedido.',
            codigo ? `*Código:* ${codigo}` : null,
            '',
            `*Nombre:* ${datos.nombre}`,
            `*Celular:* ${datos.telefono}`,
            `*Dirección:* ${datos.direccion}`,
            datos.notas ? `*Indicaciones:* ${datos.notas}` : null,
            '',
            '*Productos:*',
            ...items.map(i => `- ${i.nombre} × ${i.cantidad} = ${money(i.subtotal ?? i.precio * i.cantidad)}`),
            '',
            `*Subtotal:* ${money(t.subtotal)}`,
            `*Envío:* ${money(t.envio)}`,
            `*Total:* ${money(t.total)}`,
            `*Pago:* ${METODOS[datos.metodoPago].nombre}`,
        ];
        return lineas.filter(l => l !== null).join('\n');
    }

    /* ---------- Confirmación ---------- */
    async function revisar(e) {
        e.preventDefault();
        if (!validar()) return;
        guardarDatos();

        const datos = datosPedido();
        const items = O.cart.items();
        const t = totales();

        const ok = await O.ui.dialog({
            tone: 'info',
            icon: 'bi-receipt',
            title: 'Revisa tu pedido',
            size: 'modal-lg',
            html: `
                <p>Confirma que todo esté bien antes de enviarlo.</p>
                <div class="resumen-bloque text-start">
                    <ul class="resumen-lista">
                        ${items.map(i => `<li><span>${esc(i.nombre)} <span class="cant">× ${i.cantidad}</span></span><span>${money(i.precio * i.cantidad)}</span></li>`).join('')}
                        <li><span class="cant">Envío</span><span>${money(t.envio)}</span></li>
                    </ul>
                    <div class="total-linea"><span>Total a pagar</span><strong>${money(t.total)}</strong></div>
                </div>
                <div class="resumen-bloque text-start">
                    <dl>
                        <dt>Nombre</dt><dd>${esc(datos.nombre)}</dd>
                        <dt>Celular</dt><dd>${esc(datos.telefono)}</dd>
                        <dt>Dirección</dt><dd>${esc(datos.direccion)}</dd>
                        ${datos.notas ? `<dt>Indicaciones</dt><dd>${esc(datos.notas)}</dd>` : ''}
                        <dt>Pago</dt><dd>${esc(METODOS[datos.metodoPago].nombre)}</dd>
                    </dl>
                </div>`,
            actions: [
                { label: 'Editar datos', value: false, variant: 'btn-linea' },
                { label: 'Confirmar pedido', value: true, variant: 'btn-primario', icon: 'bi-check2' },
            ],
        });

        if (ok === true) enviar(datos, items, t);
    }

    async function enviar(datos, items, t) {
        el.confirmar.classList.add('is-loading');
        el.confirmar.disabled = true;

        try {
            const pedido = await O.api.crearPedido(datos);
            O.cart.clear();

            const url = O.utils.whatsappUrl(mensajeWhatsApp(datos, pedido.items, pedido, pedido.codigo));
            await O.ui.dialog({
                tone: 'exito',
                title: '¡Pedido recibido!',
                html: `
                    <p>Guarda este código para seguir tu pedido:</p>
                    <div class="codigo-pedido">${esc(pedido.codigo)}
                        <button type="button" data-copiar="${esc(pedido.codigo)}" aria-label="Copiar código"><i class="bi bi-copy"></i></button>
                    </div>
                    <p>Último paso: envíanos el pedido por WhatsApp para coordinar la entrega.</p>`,
                actions: [
                    { label: 'Volver al inicio', variant: 'btn-linea', href: O.config.url('index.html') },
                    { label: 'Enviar por WhatsApp', variant: 'btn-whatsapp', icon: 'bi-whatsapp', href: url, external: true },
                ],
            });
        } catch (err) {
            if (err.status === 422 && err.campos) {
                Object.keys(err.campos).forEach(k => document.getElementById(k)?.classList.add('is-invalid'));
                O.ui.dialog({
                    tone: 'aviso',
                    title: 'Revisa los datos del pedido',
                    html: `<ul class="text-start texto-suave">${Object.values(err.campos).map(m => `<li>${esc(m)}</li>`).join('')}</ul>`,
                });
                return;
            }

            // Sin backend o error del servidor: el pedido igual puede enviarse por WhatsApp
            const url = O.utils.whatsappUrl(mensajeWhatsApp(datos, items, t, null));
            O.ui.dialog({
                tone: 'aviso',
                title: 'No pudimos registrar el pedido',
                html: `
                    <p>${esc(err.message)}</p>
                    <p>Puedes enviarlo igual por WhatsApp y lo registramos nosotros. Tu carrito se mantiene.</p>`,
                actions: [
                    { label: 'Cerrar', value: false, variant: 'btn-linea' },
                    { label: 'Enviar por WhatsApp', variant: 'btn-whatsapp', icon: 'bi-whatsapp', href: url, external: true },
                ],
            });
        } finally {
            el.confirmar.classList.remove('is-loading');
            el.confirmar.disabled = false;
        }
    }

    /* ---------- Eventos ---------- */
    function bind() {
        el.items.addEventListener('click', e => {
            const li = e.target.closest('.item');
            if (!li) return;
            const id = Number(li.dataset.id);
            const item = O.cart.items().find(i => i.id === id);
            if (!item) return;

            const step = e.target.closest('[data-step]');
            if (step) O.cart.setQty(id, item.cantidad + Number(step.dataset.step));

            if (e.target.closest('[data-quitar]')) {
                li.classList.add('saliendo');
                setTimeout(() => {
                    const removed = O.cart.remove(id);
                    if (removed) {
                        O.ui.toast(`Quitaste ${removed.item.nombre}.`, {
                            tone: 'info', icon: 'bi-trash3',
                            action: { label: 'Deshacer', onClick: () => O.cart.restore(removed) },
                        });
                    }
                }, 220);
            }
        });

        el.sugerencias.addEventListener('click', e => {
            const b = e.target.closest('[data-sugerencia]');
            if (b) O.ui.addToCart(O.catalog.bySlug(b.dataset.sugerencia), 1, b);
        });

        el.form.addEventListener('input', e => {
            if (e.target.classList.contains('is-invalid') && e.target.checkValidity()) {
                e.target.classList.remove('is-invalid');
            }
            updateSteps();
        });
        el.form.addEventListener('change', e => {
            if (e.target.name === 'metodoPago') renderDetallePago();
            guardarDatos();
            updateSteps();
        });
        el.form.addEventListener('submit', revisar);

        document.addEventListener('click', async e => {
            const b = e.target.closest('[data-copiar]');
            if (!b) return;
            try {
                await navigator.clipboard.writeText(b.dataset.copiar);
                O.ui.toast('Código copiado.', { icon: 'bi-clipboard-check' });
            } catch (err) {
                O.ui.toast('No se pudo copiar. Selecciona el código y cópialo a mano.', { tone: 'peligro' });
            }
        });

        document.addEventListener('ocad:carrito', render);
        document.addEventListener('ocad:catalogo', render);
    }

    document.addEventListener('DOMContentLoaded', () => {
        el = {
            vacio: qs('[data-vacio]'),
            checkout: qs('[data-checkout]'),
            items: qs('[data-items]'),
            sugerencias: qs('[data-sugerencias]'),
            sugerenciasBloque: qs('[data-sugerencias-bloque]'),
            form: document.getElementById('form-pedido'),
            metodos: qs('[data-metodos]'),
            errorPago: qs('[data-error-pago]'),
            detallePago: qs('[data-detalle-pago]'),
            resumenCantidad: qs('[data-resumen-cantidad]'),
            subtotal: qs('[data-subtotal]'),
            envio: qs('[data-envio]'),
            total: qs('[data-total]'),
            confirmar: qs('[data-confirmar]'),
        };

        cargarDatos();
        renderDetallePago();
        bind();
        render();
    });
})(window.Ocad);
