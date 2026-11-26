<?php

declare(strict_types=1);

namespace Ocad\Services;

use Ocad\Repositories\PedidoRepository;
use Ocad\Repositories\ProductoRepository;

/**
 * Valida un pedido recibido del frontend y lo registra.
 * Los precios SIEMPRE se toman de la base de datos, nunca del navegador.
 */
final class PedidoService
{
    public const METODOS_PAGO = ['efectivo', 'nequi', 'daviplata', 'tarjeta'];

    public function __construct(
        private ProductoRepository $productos,
        private PedidoRepository $pedidos,
        private array $negocio
    ) {
    }

    /**
     * @return array{errores: array<string,string>}|array{pedido: array}
     */
    public function crear(array $input): array
    {
        $errores = [];

        $nombre    = $this->texto($input['nombre'] ?? '', 120);
        $telefono  = preg_replace('/\D+/', '', (string) ($input['telefono'] ?? '')) ?? '';
        $direccion = $this->texto($input['direccion'] ?? '', 255);
        $notas     = $this->texto($input['notas'] ?? '', 500);
        $metodo    = (string) ($input['metodoPago'] ?? '');
        $itemsIn   = $input['items'] ?? [];

        if (mb_strlen($nombre) < 3) {
            $errores['nombre'] = 'Escribe tu nombre completo.';
        }
        if (strlen($telefono) < 7 || strlen($telefono) > 15) {
            $errores['telefono'] = 'Escribe un teléfono válido, solo números (ej. 3001234567).';
        }
        if (mb_strlen($direccion) < 6) {
            $errores['direccion'] = 'Escribe la dirección completa de entrega.';
        }
        if (!in_array($metodo, self::METODOS_PAGO, true)) {
            $errores['metodoPago'] = 'Elige un método de pago.';
        }
        if (!is_array($itemsIn) || $itemsIn === []) {
            $errores['items'] = 'El carrito está vacío.';
        } elseif (count($itemsIn) > $this->negocio['max_items']) {
            $errores['items'] = 'El pedido tiene demasiados productos distintos.';
        }

        // Agrupa cantidades por producto
        $cantidades = [];
        if (!isset($errores['items'])) {
            foreach ($itemsIn as $item) {
                $id = filter_var($item['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
                $cant = filter_var($item['cantidad'] ?? null, FILTER_VALIDATE_INT, [
                    'options' => ['min_range' => 1, 'max_range' => $this->negocio['max_cantidad']],
                ]);
                if ($id === false || $cant === false) {
                    $errores['items'] = 'Hay un producto con una cantidad no válida.';
                    break;
                }
                $cantidades[$id] = min(($cantidades[$id] ?? 0) + $cant, $this->negocio['max_cantidad']);
            }
        }

        $catalogo = [];
        if (!isset($errores['items'])) {
            $catalogo = $this->productos->activosPorIds(array_keys($cantidades));
            $faltantes = array_diff(array_keys($cantidades), array_keys($catalogo));
            if ($faltantes !== []) {
                $errores['items'] = 'Algunos productos del carrito ya no están disponibles. Actualiza la página.';
            }
        }

        if ($errores !== []) {
            return ['errores' => $errores];
        }

        $items = [];
        $subtotal = 0;
        foreach ($cantidades as $id => $cant) {
            $p = $catalogo[$id];
            $linea = $p['precio'] * $cant;
            $subtotal += $linea;
            $items[] = [
                'producto_id' => $id,
                'nombre'      => $p['nombre'],
                'precio'      => $p['precio'],
                'cantidad'    => $cant,
                'subtotal'    => $linea,
            ];
        }

        $envio = (int) $this->negocio['envio'];
        $total = $subtotal + $envio;
        $codigo = $this->nuevoCodigo();

        $this->pedidos->crear(
            ['nombre' => $nombre, 'telefono' => $telefono, 'direccion' => $direccion],
            [
                'codigo'      => $codigo,
                'direccion'   => $direccion,
                'notas'       => $notas !== '' ? $notas : null,
                'metodo_pago' => $metodo,
                'subtotal'    => $subtotal,
                'envio'       => $envio,
                'total'       => $total,
            ],
            $items
        );

        return ['pedido' => [
            'codigo'     => $codigo,
            'estado'     => 'pendiente',
            'metodoPago' => $metodo,
            'subtotal'   => $subtotal,
            'envio'      => $envio,
            'total'      => $total,
            'items'      => array_map(static fn(array $i): array => [
                'nombre'   => $i['nombre'],
                'precio'   => $i['precio'],
                'cantidad' => $i['cantidad'],
                'subtotal' => $i['subtotal'],
            ], $items),
            'whatsapp'   => $this->negocio['whatsapp'],
        ]];
    }

    private function texto(mixed $value, int $max): string
    {
        $value = trim(preg_replace('/\s+/u', ' ', (string) $value) ?? '');
        return mb_substr(strip_tags($value), 0, $max);
    }

    /** Código corto y legible, sin caracteres ambiguos (0/O, 1/I). */
    private function nuevoCodigo(): string
    {
        $alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        do {
            $codigo = 'OC-';
            for ($i = 0; $i < 6; $i++) {
                $codigo .= $alfabeto[random_int(0, strlen($alfabeto) - 1)];
            }
        } while ($this->pedidos->existeCodigo($codigo));

        return $codigo;
    }
}
