-- ============================================================================
-- Yogurt Ocad — Esquema de base de datos (MySQL / MariaDB de XAMPP)
-- Importar en phpMyAdmin (http://localhost/phpmyadmin) o con:
--   C:\xampp\mysql\bin\mysql.exe -u root < backend/database/schema.sql
-- Después cargar los datos iniciales con seed.sql
-- ============================================================================

CREATE DATABASE IF NOT EXISTS yogurt_ocad
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE yogurt_ocad;

-- ---------------------------------------------------------------------------
-- Catálogo de productos
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS productos (
    id            INT UNSIGNED     NOT NULL AUTO_INCREMENT,
    slug          VARCHAR(60)      NOT NULL,
    nombre        VARCHAR(120)     NOT NULL,
    descripcion   VARCHAR(500)     NOT NULL,
    precio        INT UNSIGNED     NOT NULL COMMENT 'Precio en pesos colombianos (COP), sin decimales',
    presentacion  VARCHAR(40)      NOT NULL DEFAULT '1 litro',
    color         CHAR(7)          NOT NULL DEFAULT '#D42A3F' COMMENT 'Color del sabor en la interfaz',
    color_texto   CHAR(7)          NOT NULL DEFAULT '#FFFFFF',
    imagen        VARCHAR(255)     NULL     COMMENT 'Ruta relativa a /frontend, ej: assets/img/mora2.jpg',
    calificacion  DECIMAL(2,1)     NOT NULL DEFAULT 0.0,
    activo        TINYINT(1)       NOT NULL DEFAULT 1,
    orden         SMALLINT         NOT NULL DEFAULT 0,
    creado_en     TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_productos_slug (slug),
    KEY idx_productos_activo_orden (activo, orden)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Clientes (se identifican por teléfono)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
    id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    nombre      VARCHAR(120)  NOT NULL,
    telefono    VARCHAR(20)   NOT NULL,
    direccion   VARCHAR(255)  NOT NULL,
    creado_en   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP  NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_clientes_telefono (telefono)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pedidos (
    id                 INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    codigo             VARCHAR(20)   NOT NULL COMMENT 'Código público para seguimiento, ej: OC-7K3P9Q',
    cliente_id         INT UNSIGNED  NOT NULL,
    direccion_entrega  VARCHAR(255)  NOT NULL,
    notas              VARCHAR(500)  NULL,
    metodo_pago        ENUM('efectivo','nequi','daviplata','tarjeta') NOT NULL,
    subtotal           INT UNSIGNED  NOT NULL,
    envio              INT UNSIGNED  NOT NULL,
    total              INT UNSIGNED  NOT NULL,
    estado             ENUM('pendiente','confirmado','en_preparacion','en_camino','entregado','cancelado')
                       NOT NULL DEFAULT 'pendiente',
    creado_en          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_pedidos_codigo (codigo),
    KEY idx_pedidos_estado (estado),
    KEY idx_pedidos_cliente (cliente_id),
    CONSTRAINT fk_pedidos_cliente FOREIGN KEY (cliente_id) REFERENCES clientes (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Detalle del pedido (se guarda el nombre y precio del momento de la compra)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pedido_items (
    id               INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    pedido_id        INT UNSIGNED  NOT NULL,
    producto_id      INT UNSIGNED  NOT NULL,
    nombre_producto  VARCHAR(120)  NOT NULL,
    precio_unitario  INT UNSIGNED  NOT NULL,
    cantidad         SMALLINT UNSIGNED NOT NULL,
    subtotal         INT UNSIGNED  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_items_pedido (pedido_id),
    KEY idx_items_producto (producto_id),
    CONSTRAINT fk_items_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_items_producto FOREIGN KEY (producto_id) REFERENCES productos (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
