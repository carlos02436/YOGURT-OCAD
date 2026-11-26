/* ==========================================================================
   Configuración global del frontend
   Cada página declara <meta name="ocad-base" content="..."> con la ruta
   relativa hasta /frontend ("" en index.html, "../" en /pages).
   ========================================================================== */
window.Ocad = window.Ocad || {};

(function (O) {
    'use strict';

    const meta = document.querySelector('meta[name="ocad-base"]');
    const base = meta ? meta.content : '';

    O.config = {
        base,
        page: document.body ? document.body.dataset.page : document.documentElement.dataset.page,
        api: base + '../backend/api/',
        apiTimeout: 8000,

        negocio: 'Yogurt Ocad',
        whatsapp: '573146145727',
        telefonoVisible: '314 614 57 27',
        correo: 'info@yogurtocad.com',
        direccion: 'Calle 123 #45-67, Ciudad, País',
        horario: 'Lunes a sábado, 8:00 a.m. a 6:00 p.m.',
        envio: 5000,

        redes: {
            facebook: 'https://www.facebook.com/share/1AQnN3VmAr/',
            instagram: 'https://instagram.com',
        },

        url(path) {
            return base + path;
        },
    };
})(window.Ocad);
