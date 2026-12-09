<?php
require __DIR__.'/common.php';
$q=trim($_GET['q']??''); $min=(int)($_GET['min_price']??0); $max=(int)($_GET['max_price']??PHP_INT_MAX);
$items=[
 ['id'=>'demo-1','title'=>($q?:'BMW 530').' • 2016 • 2.0d','price'=>1350000,'year'=>2016,'mileage_km'=>148000,'city'=>'Москва','source'=>'Демо','published_at'=>'2026-12-08T12:30:00+03:00','url'=>'#','demo'=>true],
 ['id'=>'demo-2','title'=>($q?:'Kia Rio').' • 2017 • 1.6','price'=>890000,'year'=>2017,'mileage_km'=>121000,'city'=>'Казань','source'=>'Демо','published_at'=>'2026-12-07T17:10:00+03:00','url'=>'#','demo'=>true],
 ['id'=>'demo-3','title'=>($q?:'Volkswagen Passat').' • 2015 • 2.0 TDI','price'=>1190000,'year'=>2015,'mileage_km'=>190000,'city'=>'Ростов-на-Дону','source'=>'Демо','published_at'=>'2026-12-09T08:15:00+03:00','url'=>'#','demo'=>true]
];
$items=array_values(array_filter($items,fn($x)=>$x['price']>=$min && $x['price']<=$max));
$sort=$_GET['sort']??'date_desc';
usort($items,function($a,$b)use($sort){return match($sort){'price_asc'=>$a['price']<=>$b['price'],'price_desc'=>$b['price']<=>$a['price'],'date_asc'=>strcmp($a['published_at'],$b['published_at']),default=>strcmp($b['published_at'],$a['published_at'])};});
out(['items'=>$items,'count'=>count($items),'demo'=>true,'notice'=>'Показаны демонстрационные карточки, это не реальные объявления.']);