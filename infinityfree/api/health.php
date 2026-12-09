<?php
require __DIR__ . '/common.php';
try {
    $pdo->query('SELECT 1');
    out([
        'ok' => true,
        'service' => 'autoradar-infinityfree',
        'database' => 'connected',
        'message' => 'Подключение к MySQL работает.'
    ]);
} catch (Throwable $e) {
    out([
        'ok' => false,
        'database' => 'query_failed',
        'message' => 'PHP подключился, но запрос к базе не выполнился.'
    ], 503);
}
