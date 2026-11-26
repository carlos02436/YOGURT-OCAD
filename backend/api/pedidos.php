<?php
/**
 * POST /backend/api/pedidos.php           Crea un pedido.
 *   Cuerpo JSON: { nombre, telefono, direccion, notas?, metodoPago, items: [{id, cantidad}] }
 *
 * GET  /backend/api/pedidos.php?codigo=X  Consulta el estado de un pedido.
 */

declare(strict_types=1);

$config = require __DIR__ . '/../src/bootstrap.php';

use Ocad\Database;
use Ocad\Http\Request;
use Ocad\Http\Response;
use Ocad\Repositories\PedidoRepository;
use Ocad\Repositories\ProductoRepository;
use Ocad\Services\PedidoService;

$db = Database::connection($config['db']);
$pedidos = new PedidoRepository($db);

switch (Request::method()) {
    case 'POST':
        $service = new PedidoService(new ProductoRepository($db), $pedidos, $config['negocio']);
        $resultado = $service->crear(Request::json());

        if (isset($resultado['errores'])) {
            Response::error('Revisa los datos del pedido.', 422, ['campos' => $resultado['errores']]);
        }
        Response::ok($resultado['pedido'], 201);

    case 'GET':
        $codigo = strtoupper(Request::query('codigo') ?? '');
        if (!preg_match('/^OC-[A-Z0-9]{6}$/', $codigo)) {
            Response::error('El código debe tener el formato OC-XXXXXX.', 422);
        }
        $pedido = $pedidos->seguimiento($codigo);
        if ($pedido === null) {
            Response::error('No encontramos un pedido con ese código. Revisa que esté bien escrito.', 404);
        }
        Response::ok($pedido);

    default:
        Response::methodNotAllowed(['GET', 'POST']);
}
