<?php

declare(strict_types=1);

namespace Ocad\Repositories;

use PDO;
use Throwable;

final class PedidoRepository
{
    public function __construct(private PDO $db)
    {
    }

    /**
     * Guarda cliente, pedido e ítems en una sola transacción.
     *
     * @param array $cliente ['nombre','telefono','direccion']
     * @param array $pedido  ['codigo','direccion','notas','metodo_pago','subtotal','envio','total']
     * @param array $items   [['producto_id','nombre','precio','cantidad','subtotal'], ...]
     */
    public function crear(array $cliente, array $pedido, array $items): int
    {
        $this->db->beginTransaction();

        try {
            // Cliente: se identifica por teléfono y se actualizan sus datos
            $stmt = $this->db->prepare(
                'INSERT INTO clientes (nombre, telefono, direccion)
                      VALUES (:nombre, :telefono, :direccion)
                 ON DUPLICATE KEY UPDATE nombre = VALUES(nombre),
                                         direccion = VALUES(direccion),
                                         id = LAST_INSERT_ID(id)'
            );
            $stmt->execute($cliente);
            $clienteId = (int) $this->db->lastInsertId();

            $stmt = $this->db->prepare(
                'INSERT INTO pedidos
                    (codigo, cliente_id, direccion_entrega, notas, metodo_pago, subtotal, envio, total)
                 VALUES
                    (:codigo, :cliente_id, :direccion, :notas, :metodo_pago, :subtotal, :envio, :total)'
            );
            $stmt->execute($pedido + ['cliente_id' => $clienteId]);
            $pedidoId = (int) $this->db->lastInsertId();

            $stmt = $this->db->prepare(
                'INSERT INTO pedido_items
                    (pedido_id, producto_id, nombre_producto, precio_unitario, cantidad, subtotal)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            foreach ($items as $item) {
                $stmt->execute([
                    $pedidoId,
                    $item['producto_id'],
                    $item['nombre'],
                    $item['precio'],
                    $item['cantidad'],
                    $item['subtotal'],
                ]);
            }

            $this->db->commit();
            return $pedidoId;
        } catch (Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    public function existeCodigo(string $codigo): bool
    {
        $stmt = $this->db->prepare('SELECT 1 FROM pedidos WHERE codigo = ?');
        $stmt->execute([$codigo]);
        return (bool) $stmt->fetchColumn();
    }

    /** Datos públicos de seguimiento (sin teléfono ni dirección completa). */
    public function seguimiento(string $codigo): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT p.id, p.codigo, p.estado, p.metodo_pago, p.subtotal, p.envio, p.total,
                    p.creado_en, p.actualizado_en, c.nombre
               FROM pedidos p
               JOIN clientes c ON c.id = p.cliente_id
              WHERE p.codigo = ?'
        );
        $stmt->execute([$codigo]);
        $pedido = $stmt->fetch();
        if (!$pedido) {
            return null;
        }

        $stmt = $this->db->prepare(
            'SELECT nombre_producto AS nombre, precio_unitario AS precio, cantidad, subtotal
               FROM pedido_items WHERE pedido_id = ? ORDER BY id'
        );
        $stmt->execute([$pedido['id']]);
        $items = array_map(static fn(array $i): array => [
            'nombre'   => $i['nombre'],
            'precio'   => (int) $i['precio'],
            'cantidad' => (int) $i['cantidad'],
            'subtotal' => (int) $i['subtotal'],
        ], $stmt->fetchAll());

        // Solo el primer nombre del cliente
        $primerNombre = strtok((string) $pedido['nombre'], ' ') ?: '';

        return [
            'codigo'        => $pedido['codigo'],
            'estado'        => $pedido['estado'],
            'metodoPago'    => $pedido['metodo_pago'],
            'cliente'       => $primerNombre,
            'subtotal'      => (int) $pedido['subtotal'],
            'envio'         => (int) $pedido['envio'],
            'total'         => (int) $pedido['total'],
            'creadoEn'      => $pedido['creado_en'],
            'actualizadoEn' => $pedido['actualizado_en'],
            'items'         => $items,
        ];
    }
}
