<?php
/**
 * Punto de arranque común para todos los endpoints de la API.
 * - Carga la configuración
 * - Registra el autoloader de clases (namespace Ocad\ → backend/src/)
 * - Configura CORS, cabeceras JSON y manejo de errores
 */

declare(strict_types=1);

use Ocad\Http\Response;

$config = require __DIR__ . '/../config/config.php';

spl_autoload_register(static function (string $class): void {
    $prefix = 'Ocad\\';
    if (strncmp($class, $prefix, strlen($prefix)) !== 0) {
        return;
    }
    $relative = str_replace('\\', '/', substr($class, strlen($prefix)));
    $file = __DIR__ . '/' . $relative . '.php';
    if (is_file($file)) {
        require $file;
    }
});

ini_set('display_errors', $config['debug'] ? '1' : '0');
error_reporting(E_ALL);
date_default_timezone_set('America/Bogota');

// ---- CORS (solo para los orígenes permitidos) ----
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && in_array($origin, $config['cors_origins'], true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
}

header('X-Content-Type-Options: nosniff');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// ---- Errores no controlados → JSON ----
set_exception_handler(static function (Throwable $e) use ($config): void {
    error_log('[Yogurt Ocad API] ' . $e);
    $message = 'Ocurrió un error en el servidor. Intenta de nuevo en unos minutos.';
    if ($e instanceof PDOException) {
        $message = 'No hay conexión con la base de datos. Revisa que MySQL esté encendido en XAMPP '
            . 'y que la base yogurt_ocad esté importada.';
    }
    Response::error($message, 500, $config['debug'] ? ['detalle' => $e->getMessage()] : []);
});

return $config;
