<?php
/**
 * Configuración del backend.
 *
 * Los valores por defecto sirven para una instalación limpia de XAMPP
 * (usuario root sin contraseña). Para cambiarlos sin tocar este archivo,
 * copia config.local.example.php como config.local.php: ese archivo
 * no se sube al repositorio.
 */

declare(strict_types=1);

$config = [
    'db' => [
        'host'     => '127.0.0.1',
        'port'     => 3306,
        'name'     => 'yogurt_ocad',
        'user'     => 'root',
        'password' => '',
        'charset'  => 'utf8mb4',
    ],

    'negocio' => [
        'envio'            => 5000,             // Costo de envío en COP
        'whatsapp'         => '573146145727',   // Número que recibe los pedidos
        'max_items'        => 30,               // Productos distintos por pedido
        'max_cantidad'     => 50,               // Unidades por producto
    ],

    // Orígenes que pueden llamar a la API desde otro puerto (ej. Live Server).
    'cors_origins' => [
        'http://localhost',
        'http://127.0.0.1',
        'http://localhost:5501',
        'http://127.0.0.1:5501',
    ],

    // En producción debe ser false para no mostrar detalles de errores.
    'debug' => false,
];

$local = __DIR__ . '/config.local.php';
if (is_file($local)) {
    $config = array_replace_recursive($config, require $local);
}

return $config;
