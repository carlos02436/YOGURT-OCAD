-- ============================================================================
-- Yogurt Ocad — Datos iniciales del catálogo
-- Se puede ejecutar varias veces: actualiza los productos existentes por slug.
-- ============================================================================

USE yogurt_ocad;

INSERT INTO productos (id, slug, nombre, descripcion, precio, presentacion, color, color_texto, imagen, calificacion, orden) VALUES
(1, 'mora',      'Yogurt de Mora',      'Moras frescas mezcladas con yogur cremoso. Ácido, profundo y muy natural.',          10000, '1 litro', '#4B1D45', '#FFFFFF', 'assets/img/mora2.jpg',               4.0, 1),
(2, 'melocoton', 'Yogurt de Melocotón', 'Trozos de melocotón en almíbar suave. Dulce y perfecto para el desayuno.',           10000, '1 litro', '#F29E6B', '#FFFFFF', NULL,                                 4.0, 2),
(3, 'kumis',     'Kumis',               'Leche fermentada a la manera tradicional. Suave, espeso y ligeramente ácido.',        10000, '1 litro', '#E9E2D0', '#23141F', 'assets/img/envasado.jpg',            4.0, 3),
(4, 'fresa',     'Yogurt de Fresa',     'Fresas frescas picadas a mano. El favorito de la casa.',                              10000, '1 litro', '#D42A3F', '#FFFFFF', 'assets/img/sabores-artesanales.jpg', 4.0, 4),
(5, 'arequipe',  'Yogurt con Arequipe', 'Yogur natural con vetas de arequipe. Para los que prefieren algo más dulce.',          10000, '1 litro', '#B5803F', '#FFFFFF', NULL,                                 4.0, 5),
(6, 'mango',     'Yogurt de Mango',     'Mango maduro en pulpa. Tropical, fresco y con mucho cuerpo.',                         10000, '1 litro', '#F4B400', '#23141F', NULL,                                 4.0, 6)
ON DUPLICATE KEY UPDATE
    nombre = VALUES(nombre),
    descripcion = VALUES(descripcion),
    precio = VALUES(precio),
    presentacion = VALUES(presentacion),
    color = VALUES(color),
    color_texto = VALUES(color_texto),
    imagen = VALUES(imagen),
    calificacion = VALUES(calificacion),
    orden = VALUES(orden);
