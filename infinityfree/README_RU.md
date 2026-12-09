# AutoRadar для InfinityFree

## Что загружать
Загрузи **содержимое папки infinityfree** в папку `htdocs` сайта InfinityFree. Не загружай саму папку как вложенную директорию.

## 1. Создай MySQL
В панели InfinityFree открой **MySQL Databases** → создай базу данных. Скопируй MySQL Hostname, Database Name, Username и Password.

## 2. Импортируй таблицы
Открой phpMyAdmin для созданной базы, вкладка **Import**, выбери `schema.sql` и нажми Import/Go.

## 3. Настрой конфигурацию
Переименуй `config.example.php` в `config.php`. Заполни в нём параметры MySQL и токен Telegram-бота. Не отправляй эти секреты в чат и не сохраняй config.php в публичный GitHub.

## 4. Загрузи файлы
Через Online File Manager или FTP загрузи файлы и папку `api` в `htdocs`. В итоге должно быть `htdocs/index.html`, `htdocs/app.js`, `htdocs/style.css`, `htdocs/config.php`, `htdocs/api/`.

## 5. Проверь API
Открой `https://ТВОЙ-ДОМЕН/api/health.php`. Должен вернуться JSON с `"ok":true`.

## Ограничения текущей версии
Поиск пока демонстрационный — реальные объявления с площадок не подключены. PRO/PREMIUM — пока макеты, платежи Telegram Stars не подключены. Для избранного и профиля приложение должно открываться через Telegram Mini App с корректным initData.
