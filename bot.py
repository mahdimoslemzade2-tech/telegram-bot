from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, CommandHandler, CallbackQueryHandler, ContextTypes

TOKEN = "8493759372:AAF6vQs5YVQBtDUpJZqWVvWZSqR1P74Sin8"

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