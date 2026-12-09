<?php
header('Content-Type: application/json; charset=utf-8');
$q=trim(substr($_GET['q']??'',0,120));
$items=[
 ['id'=>'demo-1','title'=>($q?:'BMW 530').' • 2016 • 2.0d','price'=>1350000,'year'=>2016,'mileage_km'=>148000,'city'=>'Москва','published_at'=>'2026-12-08 12:30'],
 ['id'=>'demo-2','title'=>($q?:'BMW 530').' • 2017 • 2.0i','price'=>1480000,'year'=>2017,'mileage_km'=>121000,'city'=>'Казань','published_at'=>'2026-12-07 17:10'],
 ['id'=>'demo-3','title'=>($q?:'BMW 530').' • 2015 • 3.0d','price'=>1190000,'year'=>2015,'mileage_km'=>190000,'city'=>'Ростов-на-Дону','published_at'=>'2026-12-09 08:15']
];
$min=($_GET['min_price']??'')!==''?(float)$_GET['min_price']:null;
$max=($_GET['max_price']??'')!==''?(float)$_GET['max_price']:null;
$items=array_values(array_filter($items,fn($x)=>($min===null||$x['price']>=$min)&&($max===null||$x['price']<=$max)));
$sort=$_GET['sort']??'date_desc';
usort($items,function($a,$b)use($sort){return match($sort){'price_asc'=>$a['price']<=>$b['price'],'price_desc'=>$b['price']<=>$a['price'],default=>strcmp($b['published_at'],$a['published_at'])};});
echo json_encode(['items'=>$items,'count'=>count($items),'demo'=>true,'notice'=>'Демонстрационные объявления. Реальные источники подключаются отдельно.'],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
