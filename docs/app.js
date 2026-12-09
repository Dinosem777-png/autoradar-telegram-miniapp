const tg=window.Telegram?.WebApp;tg?.ready();tg?.expand();
const $=id=>document.getElementById(id);
const cars=[
 {title:"BMW X5 xDrive30d",price:4850000,year:2020,mileage_km:72000,city:"Москва",source:"Демо-объявление",published_at:"2026-12-08"},
 {title:"BMW X5 3.0d",price:3990000,year:2018,mileage_km:115000,city:"Санкт-Петербург",source:"Демо-объявление",published_at:"2026-12-07"},
 {title:"Kia Rio 1.6 AT",price:1290000,year:2021,mileage_km:54000,city:"Казань",source:"Демо-объявление",published_at:"2026-12-06"},
 {title:"Toyota Camry 2.5",price:2750000,year:2019,mileage_km:88000,city:"Воронеж",source:"Демо-объявление",published_at:"2026-12-05"},
 {title:"Lada Vesta SW Cross",price:1450000,year:2022,mileage_km:39000,city:"Ростов-на-Дону",source:"Демо-объявление",published_at:"2026-12-04"}
];
function money(n){return new Intl.NumberFormat('ru-RU').format(n)+' ₽'}
function search(){
 const q=$('q').value.trim().toLowerCase(),min=Number($('min').value)||0,max=Number($('max').value)||Infinity;
 let items=cars.filter(x=>(!q||x.title.toLowerCase().includes(q))&&x.price>=min&&x.price<=max);
 const sort=$('sort').value;
 if(sort==='price_asc')items.sort((a,b)=>a.price-b.price);
 else if(sort==='price_desc')items.sort((a,b)=>b.price-a.price);
 else items.sort((a,b)=>b.published_at.localeCompare(a.published_at));
 $('notice').textContent='Демо-режим: показаны тестовые карточки. Реальные объявления с площадок пока не подключены.';
 $('results').innerHTML=items.length?items.map(x=>'<article class="car"><b>'+x.title+'</b><p class="price">'+money(x.price)+'</p><p>'+x.year+' год · '+new Intl.NumberFormat('ru-RU').format(x.mileage_km)+' км · '+x.city+'</p><small>'+x.source+' · '+x.published_at+'</small></article>').join(''):'<article>По заданным условиям ничего не найдено. Попробуйте изменить запрос.</article>';
}
$('search').onclick=search;
$('profile').onclick=()=>alert('Профиль и авторизация Telegram будут подключены на следующем этапе.');
search();