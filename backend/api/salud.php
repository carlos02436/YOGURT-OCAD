<?php
/**
 * GET /backend/api/salud.php
 * Comprueba que PHP y la base de datos respondan.
 */

declare(strict_types=1);

$config = require __DIR__ . '/../src/bootstrap.php';

use Ocad\Database;
use Ocad\Http\Response;

$total = (int) Database::connection($config['db'])
    ->query('SELECT COUNT(*) FROM productos WHERE activo = 1')
    ->fetchColumn();

Response::ok(['php' => PHP_VERSION, 'baseDeDatos' => 'conectada', 'productosActivos' => $total]);
