/* ==========================================================================
   Cliente de la API PHP (backend/api)
   ========================================================================== */
(function (O) {
    'use strict';

    class ApiError extends Error {
        constructor(message, status = 0, campos = null) {
            super(message);
            this.name = 'ApiError';
            this.status = status;
            this.campos = campos;
        }

        /** true si el servidor no respondió (sin XAMPP, sin PHP o sin red). */
        get sinConexion() {
            return this.status === 0;
        }
    }

    async function request(path, options = {}) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), O.config.apiTimeout);

        let res;
        try {
            res = await fetch(O.config.api + path, {
                ...options,
                signal: controller.signal,
                headers: { Accept: 'application/json', ...(options.headers || {}) },
            });
        } catch (e) {
            throw new ApiError(
                'No pudimos conectar con el servidor. Revisa que Apache esté encendido en XAMPP.',
                0
            );
        } finally {
            clearTimeout(timer);
        }

        let body = null;
        try {
            body = await res.json();
        } catch (e) {
            throw new ApiError('El servidor respondió con datos no válidos.', res.status || 0);
        }

        if (!res.ok || !body || body.ok !== true) {
            throw new ApiError(
                (body && body.error) || 'El servidor no pudo completar la solicitud.',
                res.status,
                body && body.campos
            );
        }

        return body.data;
    }

    O.ApiError = ApiError;

    O.api = {
        productos() {
            return request('productos.php');
        },

        crearPedido(pedido) {
            return request('pedidos.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(pedido),
            });
        },

        seguimiento(codigo) {
            return request('pedidos.php?codigo=' + encodeURIComponent(codigo));
        },
    };
})(window.Ocad);
