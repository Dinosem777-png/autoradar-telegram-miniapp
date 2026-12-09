const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
const $ = id => document.getElementById(id);
const initData = tg?.initData || "";
const apiHeaders = () => initData ? { "x-telegram-init-data": initData } : {};
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
function money(n) { return new Intl.NumberFormat("ru-RU").format(n) + " ₽"; }

async function loadFavorites() {
  const box = $("favorites");
  if (!initData) {
    box.innerHTML = '<p class="muted">Открой приложение через Telegram, чтобы пользоваться избранным.</p>';
    return;
  }
  try {
    const response = await fetch("/api/favorites", { headers: apiHeaders() });
    if (!response.ok) throw new Error("Не удалось загрузить избранное");
    const data = await response.json();
    box.innerHTML = data.ids.length ? data.ids.map(id =>
      '<article class="car"><b>' + escapeHtml(id) + '</b> <button data-remove="' + escapeHtml(id) + '">Убрать</button></article>'
    ).join("") : '<p class="muted">Пока ничего не добавлено.</p>';
  } catch (e) {
    box.textContent = e.message;
  }
}

async function search() {
  const params = new URLSearchParams({ q:$("q").value, sort:$("sort").value });
  if ($("min").value) params.set("min_price", $("min").value);
  if ($("max").value) params.set("max_price", $("max").value);
  $("search").textContent = "Ищем…";
  try {
    const response = await fetch("/api/search?" + params);
    const data = await response.json();
    $("notice").textContent = data.notice;
    $("results").innerHTML = data.items.map(item => `
      <article class="car">
        <b>${escapeHtml(item.title)}</b>
        <p class="price">${money(item.price)}</p>
        <p>${item.year} год · ${new Intl.NumberFormat("ru-RU").format(item.mileage_km)} км · ${escapeHtml(item.city)}</p>
        <small>${escapeHtml(item.source)} · ${escapeHtml(item.published_at)} · ДЕМО</small>
        <p><button data-save="${escapeHtml(item.id)}">☆ В избранное</button></p>
      </article>`).join("") || '<p>По заданным условиям ничего не найдено.</p>';
  } catch (e) {
    $("notice").textContent = "Не удалось связаться с сервером.";
  } finally {
    $("search").textContent = "Найти автомобили";
  }
}

$("search").addEventListener("click", search);
$("profile").addEventListener("click", async () => {
  if (!initData) {
    alert("Открой AutoRadar через Telegram-бота, чтобы войти в профиль.");
    return;
  }
  try {
    const response = await fetch("/api/me", { headers:apiHeaders() });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Ошибка входа");
    alert("Профиль AutoRadar\nТариф: " + data.plan);
  } catch (e) { alert(e.message); }
});
document.addEventListener("click", async event => {
  const save = event.target.closest("[data-save]");
  const remove = event.target.closest("[data-remove]");
  if (!save && !remove) return;
  if (!initData) {
    alert("Избранное доступно при открытии приложения через Telegram.");
    return;
  }
  const id = (save || remove).dataset.save || (save || remove).dataset.remove;
  const method = save ? "POST" : "DELETE";
  try {
    const response = await fetch("/api/favorites/" + encodeURIComponent(id), { method, headers:apiHeaders() });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Ошибка сохранения");
    await loadFavorites();
    if (save) save.textContent = "✓ Добавлено";
  } catch (e) { alert(e.message); }
});
loadFavorites();
search();