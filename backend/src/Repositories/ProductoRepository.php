<?php

declare(strict_types=1);

namespace Ocad\Repositories;

use PDO;

final class ProductoRepository
{
    public function __construct(private PDO $db)
    {
    }

    /** Productos activos, en el orden del catálogo. */
    public function activos(): array
    {
        $rows = $this->db->query(
            'SELECT id, slug, nombre, descripcion, precio, presentacion, color, color_texto,
                    imagen, calificacion
               FROM productos
              WHERE activo = 1
           ORDER BY orden, id'
        )->fetchAll();

        return array_map([$this, 'map'], $rows);
    }

    /**
     * Productos activos por id (para validar un pedido con los precios reales).
     * @param int[] $ids
     * @return array<int, array> indexado por id
     */
    public function activosPorIds(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $stmt = $this->db->prepare(
            "SELECT id, nombre, precio FROM productos WHERE activo = 1 AND id IN ($placeholders)"
        );
        $stmt->execute(array_values($ids));

        $result = [];
        foreach ($stmt->fetchAll() as $row) {
            $result[(int) $row['id']] = [
                'id'     => (int) $row['id'],
                'nombre' => $row['nombre'],
                'precio' => (int) $row['precio'],
            ];
        }

        return $result;
    }

    private function map(array $row): array
    {
        return [
            'id'           => (int) $row['id'],
            'slug'         => $row['slug'],
            'nombre'       => $row['nombre'],
            'descripcion'  => $row['descripcion'],
            'precio'       => (int) $row['precio'],
            'presentacion' => $row['presentacion'],
            'color'        => $row['color'],
            'colorTexto'   => $row['color_texto'],
            'imagen'       => $row['imagen'],
            'calificacion' => (float) $row['calificacion'],
        ];
    }
}
