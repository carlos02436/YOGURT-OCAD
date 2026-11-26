/* ==========================================================================
   Efectos 3D sin dependencias
   - [data-tilt]            tarjeta que se inclina con el puntero
   - [data-parallax-stage]  escena con capas [data-depth] que siguen al ratón
   - [data-reveal]          aparece al entrar en pantalla
   Respeta prefers-reduced-motion y no aplica tilt en pantallas táctiles.
   Para contenido creado con JS: Ocad.effects.refresh(contenedor)
   ========================================================================== */
(function (O) {
    'use strict';

    document.documentElement.classList.add('js');

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function initTilt(el) {
        if (el.dataset.tiltReady) return;
        el.dataset.tiltReady = '1';

        const max = parseFloat(el.dataset.tilt) || 10;
        let frame = null;
        const depthChildren = () => el.querySelectorAll('[data-depth]');

        el.addEventListener('pointerenter', () => {
            el.classList.add('is-tilting');
            el.style.transition = 'transform .15s ease-out, box-shadow .5s';
            depthChildren().forEach(c => c.style.setProperty('--d', c.dataset.depth));
        });

        el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            if (frame) cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                el.style.setProperty('--ry', ((px - 0.5) * max * 2).toFixed(2) + 'deg');
                el.style.setProperty('--rx', ((0.5 - py) * max * 2).toFixed(2) + 'deg');
                el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
                el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
            });
        });

        el.addEventListener('pointerleave', () => {
            el.classList.remove('is-tilting');
            el.style.transition = 'transform .7s cubic-bezier(.22,1,.36,1), box-shadow .5s';
            el.style.setProperty('--rx', '0deg');
            el.style.setProperty('--ry', '0deg');
            // Al salir, cada capa vuelve a su profundidad de reposo (--d-base en CSS, o 0)
            depthChildren().forEach(c => c.style.removeProperty('--d'));
        });
    }

    function initParallax(stage) {
        const layers = [...stage.querySelectorAll('[data-depth]')];
        let frame = null;

        function move(x, y) {
            if (frame) cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                layers.forEach(layer => {
                    const d = parseFloat(layer.dataset.depth) || 0;
                    const rot = layer.classList.contains('vaso')
                        ? ` rotateY(${(x * 12).toFixed(2)}deg) rotateX(${(-y * 10).toFixed(2)}deg)`
                        : '';
                    layer.style.transform =
                        `translate3d(${(x * d * 0.6).toFixed(1)}px, ${(y * d * 0.6).toFixed(1)}px, ${d}px)${rot}`;
                });
            });
        }

        const zone = stage.closest('section') || stage;
        zone.addEventListener('pointermove', e => {
            const r = zone.getBoundingClientRect();
            move((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
        });
        zone.addEventListener('pointerleave', () => move(0, 0));
        move(0, 0);
    }

    let observer = null;

    function observeReveal(root) {
        const items = root.querySelectorAll('[data-reveal]:not(.is-visible)');
        if (!('IntersectionObserver' in window) || reduceMotion) {
            items.forEach(i => i.classList.add('is-visible'));
            return;
        }
        if (!observer) {
            observer = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        }
        items.forEach(i => observer.observe(i));
    }

    O.effects = {
        refresh(root = document) {
            observeReveal(root);
            if (!reduceMotion && finePointer) root.querySelectorAll('[data-tilt]').forEach(initTilt);
        },
    };

    document.addEventListener('DOMContentLoaded', () => {
        O.effects.refresh(document);
        if (!reduceMotion) document.querySelectorAll('[data-parallax-stage]').forEach(initParallax);
    });
})(window.Ocad = window.Ocad || {});
