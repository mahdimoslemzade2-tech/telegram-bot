import os
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, CommandHandler, CallbackQueryHandler, ContextTypes

# SECURITY: token must come from environment, never hardcoded.
# NOTE: the previous token was committed to git history — rotate it in BotFather.
TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
if not TOKEN:
    raise RuntimeError("TELEGRAM_BOT_TOKEN environment variable is not set")

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    keyboard = [
        [
            InlineKeyboardButton("فارسی", callback_data="fa"),
            InlineKeyboardButton("ENGLISH", callback_data="en")
        ]
    ]

    await update.message.reply_text(
        "سلام 👋\nزبان خود را انتخاب کنید:",
        reply_markup=InlineKeyboardMarkup(keyboard)
    )

async def button(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()

    if query.data == "fa":
        await query.edit_message_text("🇮🇷 فارسی انتخاب شد")
    else:
        await query.edit_message_text("🇬🇧 English selected")

app = Application.builder().token(TOKEN).build()

app.add_handler(CommandHandler("start", start))
app.add_handler(CallbackQueryHandler(button))

app.run_polling()
