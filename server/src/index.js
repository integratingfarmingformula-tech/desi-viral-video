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

// আপাতত ভিডিওগুলো মেমোরিতে রাখা হবে
const channelVideos = [];

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    app: 'Desi Viral Video BD'
  });
});

// চ্যানেলের ভিডিও লিস্ট
app.get('/api/videos', (req, res) => {
  res.json({
    ok: true,
    videos: channelVideos.map(video => ({
      id: video.id,
      title: video.title,
      date: video.date
    }))
  });
});

// বিজ্ঞাপন সম্পন্ন
app.post('/api/ads/complete', (req, res) => {
  const { userId, videoId, providerVerified } = req.body;

  if (!userId || !videoId) {
    return res.status(400).json({
      error: 'Missing userId or videoId'
    });
  }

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

// ভিডিও পাঠানো
app.post('/api/videos/deliver', async (req, res) => {
  const {
    userId,
    videoId,
    chatId
  } = req.body;

  if (!userId || !videoId || !chatId) {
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

  const video = channelVideos.find(
    item => item.id === String(videoId)
  );

  if (!video) {
    return res.status(404).json({
      error: 'Video not found'
    });
  }

  try {
    const message = await sendVideoToTelegram(
      chatId,
      video.fileId,
      'Your video is ready! This video will be deleted after 30 minutes.'
    );

    setTimeout(async () => {
      try {
        await deleteTelegramMessage(
          chatId,
          message.message_id
        );
        console.log('Video message deleted');
      } catch (error) {
        console.error('Delete failed:', error.message);
      }
    }, DELETE_AFTER_MS);

    res.json({
      ok: true,
      messageId: message.message_id,
      deleteAfterMinutes: 30
    });

  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      error: 'Video delivery failed'
    });
  }
});

// Telegram bot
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
      const url =
        `https://api.telegram.org/bot${token}/getUpdates` +
        `?timeout=30&offset=${offset}` +
        `&allowed_updates=%5B%22message%22%2C%22channel_post%22%5D`;

      const response = await fetch(url);
      const data = await response.json();

      if (!data.ok) {
        throw new Error(data.description || 'Polling failed');
      }

      for (const update of data.result) {
        offset = update.update_id + 1;

        // /start command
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

        // চ্যানেলে নতুন ভিডিও আপলোড হলে সংগ্রহ
        const post = update.channel_post;

        if (post?.video) {
          const videoId = String(post.message_id);

          const alreadyExists = channelVideos.some(
            video => video.id === videoId
          );

          if (!alreadyExists) {
            channelVideos.push({
              id: videoId,
              title: post.caption || `Video ${videoId}`,
              fileId: post.video.file_id,
              date: post.date
            });

            console.log('New channel video saved:', videoId);
          }
        }
      }

    } catch (error) {
      console.error('Bot error:', error.message);
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startBot();
});

