<?php
require __DIR__ . '/common.php';
$user = require_user($config, $pdo);
out(['ok'=>true, 'user'=>$user, 'plan'=>'free']);
