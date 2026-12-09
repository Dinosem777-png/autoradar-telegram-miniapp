const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>new Intl.NumberFormat("ru-RU").format(n)+" ₽";
const tg=window.Telegram?.WebApp;
if(tg){tg.ready();tg.expand();}
const initData=()=>tg?.initData||"";
async function api(url,options={}){
  const headers={...(options.headers||{}),"Content-Type":"application/json","X-Telegram-Init-Data":initData()};
  const response=await fetch(url,{...options,headers});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||"Ошибка запроса");
  return data;
}
let found=[];
async function loadFavorites(){
  if(!initData()){$("favorites").textContent="Избранное доступно после открытия приложения через Telegram.";return;}
  try{
    const data=await api("api/favorites.php");
    $("favorites").innerHTML=(data.items||[]).map(x=>'<article><b>'+esc(x.title)+'</b><p class="price">'+money(x.price)+'</p><button class="remove-fav" data-id="'+esc(x.id)+'">Убрать</button></article>').join("")||"Пока ничего не добавлено.";
  }catch(e){$("favorites").textContent=e.message;}
}
async function search(){
  const p=new URLSearchParams({q:$("q").value,sort:$("sort").value,min_price:$("min").value,max_price:$("max").value});
  $("search").textContent="Ищем…";
  try{
    const r=await fetch("api/search.php?"+p);const d=await r.json();found=d.items||[];
    $("notice").textContent=d.notice;
    $("results").innerHTML=found.map(x=>'<article><b>'+esc(x.title)+'</b><p class="price">'+money(x.price)+'</p><p>'+x.year+' год · '+x.mileage_km+' км · '+esc(x.city)+'</p><small>Демо · '+esc(x.published_at)+'</small><p><button class="add-fav" data-id="'+esc(x.id)+'">☆ В избранное</button></p></article>').join("")||"Ничего не найдено";
  }catch(e){$("notice").textContent="Ошибка сервера: "+e.message;}
  finally{$("search").textContent="Найти автомобили";}
}
$("search").onclick=search;
$("profile").onclick=async()=>{
  if(!initData()){
    const w=window.Telegram?.WebApp;
    alert("Диагностика Telegram:\nWebApp SDK: "+(w?"загружен":"не загружен")+"\ninitData: "+(w?.initData ? "получены ("+w.initData.length+" символов)" : "пусто")+"\nПлатформа: "+(w?.platform||"не определена")+"\nВерсия: "+(w?.version||"не определена"));
    return;
  }
  try{const data=await api("api/me.php");const u=data.user||{};alert("Профиль подключён. "+(u.first_name||"Пользователь")+" · тариф: "+(data.plan||"free"));}
  catch(e){alert(e.message);}
};
$("results").addEventListener("click",async e=>{
  const btn=e.target.closest(".add-fav");if(!btn)return;
  if(!initData()){alert("Чтобы добавлять объявления в избранное, откройте AutoRadar через Telegram.");return;}
  const item=found.find(x=>x.id===btn.dataset.id);if(!item)return;
  btn.disabled=true;
  try{await api("api/favorites.php",{method:"POST",body:JSON.stringify(item)});btn.textContent="✓ В избранном";await loadFavorites();}
  catch(err){alert(err.message);btn.disabled=false;}
});
$("favorites").addEventListener("click",async e=>{
  const btn=e.target.closest(".remove-fav");if(!btn)return;
  try{await api("api/favorites.php",{method:"DELETE",body:JSON.stringify({id:btn.dataset.id})});await loadFavorites();}
  catch(err){alert(err.message);}
});
search();loadFavorites();
