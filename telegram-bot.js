// telegram-bot-working.js
import TelegramBot from "node-telegram-bot-api";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config();

const prisma = new PrismaClient();

console.log("🤖 Starting Turtle Bot...");

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, {
  polling: {
    interval: 1000,
    timeout: 30,
    retryTimeout: 5000
  }
});

// Verify connection on startup
bot.getMe()
  .then((botInfo) => {
    console.log("✅ Bot connected successfully!");
    console.log(`🐢 Bot: @${botInfo.username}`);
    console.log("📡 Listening for /get commands...");
  })
  .catch((error) => {
    console.error("❌ Connection failed:", error.message);
  });

bot.on("polling_error", (error) => {
  console.error("Polling error:", error.message);
});

// Handle /get command
bot.onText(/\/get (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const code = match[1].trim();

  console.log(`📨 Received /get command for code: ${code} from ${chatId}`);

  try {
    const record = await prisma.mediaUpload.findUnique({ where: { code } });

    if (!record) {
      console.log(`❌ No media found for code: ${code}`);
      return bot.sendMessage(chatId, "❌ No media found for that code.");
    }

    console.log(`✅ Found ${record.type}: ${record.url}`);

    if (record.type === "photo") {
      await bot.sendPhoto(chatId, record.url, {
        caption: `📸 Your uploaded photo (code: ${record.code})`,
      });
    } else if (record.type === "video") {
      await bot.sendVideo(chatId, record.url, {
        caption: `🎥 Your uploaded video (code: ${record.code})`,
      });
    } else {
      await bot.sendMessage(chatId, `📁 Here's your file: ${record.url}`);
    }
    
    console.log(`✅ Successfully sent ${record.type} for code: ${code}`);
  } catch (err) {
    console.error("❌ Bot command error:", err);
    bot.sendMessage(chatId, "⚠️ Something went wrong. Please try again later.");
  }
});

// Handle start command
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(
    chatId,
    `🐢 Welcome to Turtle Bot!\n\nUse /get CODE to retrieve your uploaded media.\nExample: /get ABC123`
  );
});

// Handle any other messages
bot.on("message", (msg) => {
  if (msg.text && !msg.text.startsWith("/")) {
    console.log(`💬 Received message: ${msg.text}`);
    bot.sendMessage(
      msg.chat.id,
      "📝 Send /get CODE to retrieve your media\nExample: /get ABC123"
    );
  }
});

console.log("🚀 Bot setup complete. Keep the VPN connected!");