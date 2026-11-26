/* ==========================================================================
   Utilidades compartidas
   ========================================================================== */
(function (O) {
    'use strict';

    const moneyFmt = new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0,
    });

    O.utils = {
        /** Escapa texto para insertarlo en HTML. */
        esc(value) {
            return String(value ?? '').replace(/[&<>"']/g, c => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
            }[c]));
        },

        money(value) {
            return moneyFmt.format(Number(value) || 0).replace(/\s/g, '');
        },

        plural(n, uno, varios) {
            return `${n} ${n === 1 ? uno : varios}`;
        },

        qs(sel, root = document) { return root.querySelector(sel); },
        qsa(sel, root = document) { return [...root.querySelectorAll(sel)]; },

        debounce(fn, ms = 200) {
            let t;
            return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
        },

        /** Normaliza texto para búsquedas: minúsculas y sin tildes. */
        normalize(text) {
            return String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        },

        stars(rating) {
            const full = Math.round(Number(rating) || 0);
            return '★'.repeat(full) + '☆'.repeat(Math.max(0, 5 - full));
        },

        whatsappUrl(message) {
            return `https://wa.me/${O.config.whatsapp}?text=${encodeURIComponent(message)}`;
        },

        prefersReducedMotion() {
            return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        },
    };
})(window.Ocad);
