<?php
require __DIR__.'/common.php'; $id=require_user($config);
if($_SERVER['REQUEST_METHOD']==='GET'){
 $s=$pdo->prepare('SELECT listing_id FROM favorites WHERE telegram_id=? ORDER BY created_at DESC');$s->execute([$id]);out(['ids'=>array_column($s->fetchAll(),'listing_id')]);
}
$body=body_json();$listing=trim((string)($body['listing_id']??''));if($listing===''||!preg_match('/^[a-zA-Z0-9_-]{1,100}$/',$listing))out(['error'=>'Некорректный ID объявления'],400);
if($_SERVER['REQUEST_METHOD']==='POST'){
 $pdo->prepare('INSERT IGNORE INTO users (telegram_id) VALUES (?)')->execute([$id]);
 $pdo->prepare('INSERT IGNORE INTO favorites (telegram_id,listing_id) VALUES (?,?)')->execute([$id,$listing]);out(['ok'=>true]);
}
if($_SERVER['REQUEST_METHOD']==='DELETE'){
 $pdo->prepare('DELETE FROM favorites WHERE telegram_id=? AND listing_id=?')->execute([$id,$listing]);out(['ok'=>true]);
}
out(['error'=>'Method not allowed'],405);