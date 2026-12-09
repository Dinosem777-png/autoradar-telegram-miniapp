<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out(array $data, int $status=200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$configFile = dirname(__DIR__) . '/config.php';
if (!is_file($configFile)) out(['error'=>'Не найден config.php в корне сайта.'], 503);
$config = require $configFile;
try {
    foreach (['db_host','db_name','db_user','db_pass'] as $key) {
        if (!isset($config[$key]) || $config[$key] === '') throw new RuntimeException('Проверьте параметр '.$key.' в config.php.');
    }
    $pdo = new PDO(
        'mysql:host='.$config['db_host'].';dbname='.$config['db_name'].';charset=utf8mb4',
        $config['db_user'],
        $config['db_pass'],
        [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]
    );
} catch (Throwable $e) {
    out(['error'=>'Не удалось подключиться к базе данных. Проверьте настройки config.php.'], 503);
}

function telegram_user(array $config): ?array {
    $init = $_SERVER['HTTP_X_TELEGRAM_INIT_DATA'] ?? '';
    if ($init === '' || empty($config['bot_token'])) return null;
    parse_str($init, $data);
    $hash = $data['hash'] ?? '';
    if ($hash === '') return null;
    unset($data['hash']);
    ksort($data);
    $parts = [];
    foreach ($data as $key=>$value) $parts[] = $key.'='.$value;
    // Telegram Web App validation: secret_key = HMAC_SHA256("WebAppData", bot_token)
    $secret = hash_hmac('sha256', 'WebAppData', $config['bot_token'], true);
    $check = hash_hmac('sha256', implode("\n", $parts), $secret);
    if (!hash_equals($check, $hash)) return null;
    if (!isset($data['auth_date']) || abs(time()-(int)$data['auth_date']) > 86400) return null;
    $user = json_decode($data['user'] ?? '{}', true);
    return is_array($user) && isset($user['id']) ? $user : null;
}

function require_user(array $config, PDO $pdo): array {
    $user = telegram_user($config);
    if (!$user) out(['error'=>'Откройте AutoRadar через Telegram Mini App.'], 401);
    $stmt = $pdo->prepare(
        'INSERT INTO users (telegram_id, username, first_name) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE username=VALUES(username), first_name=VALUES(first_name)'
    );
    $stmt->execute([(string)$user['id'], $user['username'] ?? null, $user['first_name'] ?? null]);
    $stmt = $pdo->prepare('SELECT id, telegram_id, username, first_name, created_at FROM users WHERE telegram_id=? LIMIT 1');
    $stmt->execute([(string)$user['id']]);
    return $stmt->fetch() ?: out(['error'=>'Не удалось создать профиль пользователя.'], 500);
}

function body_json(): array {
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}
