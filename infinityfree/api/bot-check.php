<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$configFile = dirname(__DIR__) . '/config.php';
if (!is_file($configFile)) {
    http_response_code(503);
    echo json_encode(['ok'=>false, 'error'=>'config.php не найден']);
    exit;
}
$config = require $configFile;
$token = $config['bot_token'] ?? '';
if (!is_string($token) || trim($token) === '') {
    http_response_code(503);
    echo json_encode(['ok'=>false, 'error'=>'bot_token не заполнен']);
    exit;
}

$url = 'https://api.telegram.org/bot' . trim($token) . '/getMe';
$body = false;
if (function_exists('curl_init')) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 15,
    ]);
    $body = curl_exec($ch);
    $curlError = curl_error($ch);
    curl_close($ch);
    if ($body === false) {
        http_response_code(502);
        echo json_encode(['ok'=>false, 'error'=>'Не удалось связаться с Telegram API: '.$curlError], JSON_UNESCAPED_UNICODE);
        exit;
    }
} else {
    $context = stream_context_create(['http'=>['timeout'=>15]]);
    $body = @file_get_contents($url, false, $context);
}
if (!is_string($body)) {
    http_response_code(502);
    echo json_encode(['ok'=>false, 'error'=>'Сервер не смог обратиться к Telegram API']);
    exit;
}
$result = json_decode($body, true);
if (!is_array($result) || empty($result['ok'])) {
    http_response_code(400);
    echo json_encode(['ok'=>false, 'error'=>'Telegram отклонил токен. Проверьте токен в config.php.'], JSON_UNESCAPED_UNICODE);
    exit;
}
echo json_encode([
    'ok'=>true,
    'bot_username'=>$result['result']['username'] ?? null,
    'bot_name'=>$result['result']['first_name'] ?? null,
    'message'=>'Токен действителен. Сверьте bot_username с ботом, через которого открываете AutoRadar.'
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
