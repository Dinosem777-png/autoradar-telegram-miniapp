<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function out(array $data, int $status=200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
$configFile = dirname(__DIR__) . '/config.php';
if (!file_exists($configFile)) out(['error'=>'Не настроен config.php. Скопируйте config.example.php и укажите данные MySQL.'],503);
$config = require $configFile;
try {
  $pdo = new PDO('mysql:host='.$config['db_host'].';dbname='.$config['db_name'].';charset=utf8mb4', $config['db_user'], $config['db_pass'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
} catch (Throwable $e) { out(['error'=>'Не удалось подключиться к MySQL. Проверьте настройки базы.'],503); }
function telegram_user(array $config): ?string {
  $init = $_SERVER['HTTP_X_TELEGRAM_INIT_DATA'] ?? '';
  if ($init === '' || empty($config['bot_token'])) return null;
  parse_str($init, $data);
  $hash = $data['hash'] ?? '';
  if ($hash === '') return null;
  unset($data['hash']);
  ksort($data);
  $parts=[]; foreach($data as $k=>$v) $parts[]=$k.'='.$v;
  $secret = hash_hmac('sha256', $config['bot_token'], 'WebAppData', true);
  $check = hash_hmac('sha256', implode("\n",$parts), $secret);
  if (!hash_equals($check, $hash)) return null;
  if (isset($data['auth_date']) && abs(time()-(int)$data['auth_date'])>86400) return null;
  $user=json_decode($data['user'] ?? '{}',true);
  return isset($user['id']) ? (string)$user['id'] : null;
}
function require_user(array $config): string { $id=telegram_user($config); if(!$id) out(['error'=>'Нужен действительный вход через Telegram Mini App.'],401); return $id; }
function body_json(): array { $d=json_decode(file_get_contents('php://input'),true); return is_array($d)?$d:[]; }
