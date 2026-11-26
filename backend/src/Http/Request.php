<?php

declare(strict_types=1);

namespace Ocad\Http;

final class Request
{
    public static function method(): string
    {
        return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    }

    /**
     * Lee el cuerpo JSON de la petición (máx. 64 KB).
     */
    public static function json(): array
    {
        $raw = file_get_contents('php://input', false, null, 0, 65536);
        if ($raw === false || trim($raw) === '') {
            Response::error('La petición no trae datos.', 400);
        }

        $data = json_decode($raw, true);
        if (!is_array($data)) {
            Response::error('Los datos enviados no son un JSON válido.', 400);
        }

        return $data;
    }

    public static function query(string $key): ?string
    {
        $value = $_GET[$key] ?? null;
        return is_string($value) ? trim($value) : null;
    }
}
