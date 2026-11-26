<?php
/**
 * GET /backend/api/productos.php
 * Lista los productos activos del catálogo.
 */

declare(strict_types=1);

$config = require __DIR__ . '/../src/bootstrap.php';

use Ocad\Database;
use Ocad\Http\Request;
use Ocad\Http\Response;
use Ocad\Repositories\ProductoRepository;

if (Request::method() !== 'GET') {
    Response::methodNotAllowed(['GET']);
}

$repo = new ProductoRepository(Database::connection($config['db']));

Response::ok([
    'productos' => $repo->activos(),
    'envio'     => $config['negocio']['envio'],
    'whatsapp'  => $config['negocio']['whatsapp'],
]);
