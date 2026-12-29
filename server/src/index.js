
import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import {
  recordAdCompletion,
  getAdCompletionCount
} from './store.js';

import {
  sendVideoToTelegram,
  deleteTelegramMessage
} from './telegram.js';

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const REQUIRED_ADS = 3;
const DELETE_AFTER_MS = 30 * 60 * 1000;

// Server health check
app.get('/health', (req, res) => {
  res.json({
    ok: true,
    app: 'Desi Viral Video BD'
  });
});

// Record completed advertisement
app.post('/api/ads/complete', (req, res) => {
  const { userId, videoId, providerVerified } = req.body;

  if (!userId || !videoId) {
    return res.status(400).json({
      error: 'Missing userId or videoId'
    });
  }

  // This is not a substitute for real ad-network verification.
  if (providerVerified !== true) {
    return res.status(403).json({
      error: 'Ad verification required'
    });
  }

  const completedAds = recordAdCompletion(
    String(userId),
    String(videoId)
  );

  res.json({
    completedAds,
    requiredAds: REQUIRED_ADS,
    unlocked: completedAds >= REQUIRED_ADS
  });
});

// Deliver video and schedule deletion
app.post('/api/videos/deliver', async (req, res) => {
  const {
    userId,
    videoId,
    chatId,
    telegramFileId
  } = req.body;

  if (!userId || !videoId || !chatId || !telegramFileId) {
    return res.status(400).json({
      error: 'Missing required information'
    });
  }

  const count = getAdCompletionCount(
    String(userId),
    String(videoId)
  );

  if (count < REQUIRED_ADS) {
    return res.status(403).json({
      error: 'Complete 3 ads first'
    });
  }

  try {
    const message = await sendVideoToTelegram(
      chatId,
      telegramFileId,
      'Your video is ready! This video will be deleted after 30 minutes.'
    );

    // Schedule Telegram message deletion after 30 minutes.
    setTimeout(async () => {
      try {
        await deleteTelegramMessage(
          chatId,
          message.message_id
        );

        console.log(
          `Video message ${message.message_id} deleted`
        );
      } catch (error) {
        console.error(
          'Automatic video deletion failed:',
          error.message
        );
      }
    }, DELETE_AFTER_MS);

    return res.json({
      ok: true,
      messageId: message.message_id,
      deleteAfterMinutes: 30
    });

  } catch (error) {
    console.error('Video delivery error:', error.message);

    return res.status(500).json({
      error: 'Video delivery failed'
    });
  }
});

// Telegram bot start command
async function startBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    console.log('Telegram bot token is missing');
    return;
  }

  let offset = 0;

  console.log('Telegram bot polling started');

  while (true) {
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${token}/getUpdates?timeout=30&offset=${offset}`
      );

      const data = await response.json();

      if (!data.ok) {
        throw new Error(
          data.description || 'Telegram polling failed'
        );
      }

      for (const update of data.result) {
        offset = update.update_id + 1;

        const message = update.message;

        if (message?.text === '/start') {
          await fetch(
            `https://api.telegram.org/bot${token}/sendMessage`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                chat_id: message.chat.id,
                text: 'স্বাগতম! Desi Viral Video BD-তে আপনাকে স্বাগতম।'
              })
            }
          );
        }
      }

    } catch (error) {
      console.error('Bot error:', error.message);

      await new Promise(resolve =>
        setTimeout(resolve, 5000)
      );
    }
  }
}

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startBot();
});
