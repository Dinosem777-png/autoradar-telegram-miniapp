import os
from telegram import WebAppInfo, KeyboardButton, ReplyKeyboardMarkup
from telegram.ext import Application, CommandHandler, ContextTypes

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
WEBAPP_URL = os.getenv("WEBAPP_URL", "")

async def start(update, context: ContextTypes.DEFAULT_TYPE):
    if not WEBAPP_URL:
        await update.message.reply_text("AutoRadar: укажите WEBAPP_URL в настройках.")
        return
    keyboard = [[KeyboardButton("🚗 Открыть AutoRadar", web_app=WebAppInfo(url=WEBAPP_URL))]]
    await update.message.reply_text("🚗 AutoRadar — поиск автомобилей в одном приложении.", reply_markup=ReplyKeyboardMarkup(keyboard, resize_keyboard=True))

def main():
    if not BOT_TOKEN:
        raise RuntimeError("Set BOT_TOKEN in .env")
    app = Application.builder().token(BOT_TOKEN).build()
    app.add_handler(CommandHandler("start", start))
    app.run_polling()

if __name__ == "__main__":
    main()
