<?php
require __DIR__ . '/common.php';
$user = require_user($config, $pdo);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT l.external_id AS id, l.title, l.price, l.year, l.mileage_km, l.city, l.source, l.published_at, l.url, l.image
         FROM favorites f JOIN listings l ON l.id=f.listing_id
         WHERE f.user_id=? ORDER BY f.created_at DESC'
    );
    $stmt->execute([$user['id']]);
    out(['ok'=>true, 'items'=>$stmt->fetchAll()]);
}

if ($method === 'POST') {
    $data = body_json();
    $externalId = trim((string)($data['id'] ?? ''));
    $title = trim((string)($data['title'] ?? ''));
    if ($externalId === '' || $title === '') out(['error'=>'Не хватает данных объявления.'], 400);
    $price = max(0, (int)($data['price'] ?? 0));
    $year = isset($data['year']) ? (int)$data['year'] : null;
    $mileage = isset($data['mileage_km']) ? (int)$data['mileage_km'] : null;
    $city = trim((string)($data['city'] ?? ''));
    $source = trim((string)($data['source'] ?? 'AutoRadar'));
    $published = !empty($data['published_at']) ? (string)$data['published_at'] : date('Y-m-d H:i:s');
    $url = trim((string)($data['url'] ?? ''));
    $image = trim((string)($data['image'] ?? ''));
    $stmt = $pdo->prepare('SELECT id FROM listings WHERE external_id=? LIMIT 1');
    $stmt->execute([$externalId]);
    $listingId = $stmt->fetchColumn();
    if (!$listingId) {
        $stmt = $pdo->prepare(
            'INSERT INTO listings (external_id,title,price,year,mileage_km,city,source,published_at,url,image,demo)
             VALUES (?,?,?,?,?,?,?,?,?,?,1)'
        );
        $stmt->execute([$externalId,$title,$price,$year,$mileage,$city,$source,$published,$url,$image]);
        $listingId = (int)$pdo->lastInsertId();
    }
    $stmt = $pdo->prepare('INSERT IGNORE INTO favorites (user_id, listing_id) VALUES (?, ?)');
    $stmt->execute([$user['id'], $listingId]);
    out(['ok'=>true, 'message'=>'Объявление добавлено в избранное.']);
}

if ($method === 'DELETE') {
    $data = body_json();
    $externalId = trim((string)($data['id'] ?? ''));
    if ($externalId === '') out(['error'=>'Не указан ID объявления.'], 400);
    $stmt = $pdo->prepare(
        'DELETE f FROM favorites f JOIN listings l ON l.id=f.listing_id
         WHERE f.user_id=? AND l.external_id=?'
    );
    $stmt->execute([$user['id'], $externalId]);
    out(['ok'=>true, 'message'=>'Объявление удалено из избранного.']);
}
header('Allow: GET, POST, DELETE');
out(['error'=>'Метод не поддерживается.'], 405);
