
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

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const REQUIRED_ADS = 3;
const DELETE_AFTER_MS = 30 * 60 * 1000;

// ভিডিও তালিকা
const channelVideos = [];

// Health check
app.get('/health', (req, res) => {
  res.json({
    ok: true,
    app: 'Desi Viral Video BD'
  });
});

// ওয়েবসাইটে ভিডিওর তালিকা
app.get('/api/videos', (req, res) => {
  res.json({
    ok: true,
    videos: channelVideos.map(video => ({
      id: video.id,
      title: video.title,
      date: video.date,
      thumbnailUrl: video.thumbnailFileId
        ? `https://${req.get('host')}/api/videos/${video.id}/thumbnail`
        : null
    }))
  });
});

// Telegram থেকে Thumbnail এনে ওয়েবসাইটে দেখানো
app.get('/api/videos/:id/thumbnail', async (req, res) => {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;

    if (!token) {
      return res.status(500).send('Bot token missing');
    }

    const video = channelVideos.find(
      item => item.id === req.params.id
    );

    if (!video || !video.thumbnailFileId) {
      return res.status(404).send('Thumbnail not found');
    }

    const fileResponse = await fetch(
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(video.thumbnailFileId)}`
    );

    const fileData = await fileResponse.json();

    if (!fileData.ok || !fileData.result.file_path) {
      throw new Error('Telegram thumbnail not found');
    }

    const imageResponse = await fetch(
      `https://api.telegram.org/file/bot${token}/${fileData.result.file_path}`
    );

    if (!imageResponse.ok) {
      throw new Error('Thumbnail download failed');
    }

    const imageBuffer = Buffer.from(
      await imageResponse.arrayBuffer()
    );

    res.setHeader(
      'Content-Type',
      imageResponse.headers.get('content-type') || 'image/jpeg'
    );

    res.setHeader('Cache-Control', 'public, max-age=3600');

    return res.send(imageBuffer);

  } catch (error) {
    console.error('Thumbnail error:', error.message);
    return res.status(500).send('Thumbnail loading failed');
  }
});

// বিজ্ঞাপন সম্পন্ন (পরীক্ষামূলক)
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

  return res.json({
    completedAds,
    requiredAds: REQUIRED_ADS,
    unlocked: completedAds >= REQUIRED_ADS
  });
});

// Telegram-এ ভিডিও পাঠানো
app.post('/api/videos/deliver', async (req, res) => {
  const { userId, videoId, chatId } = req.body;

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
      'আপনার ভিডিও প্রস্তুত! ৩০ মিনিট পর ভিডিওটি মুছে যাবে।'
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

// Telegram Bot polling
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
        `https://api.telegram.org/bot${token}/getUpdates?timeout=30&offset=${offset}&allowed_updates=%5B%22message%22%2C%22channel_post%22%5D`
      );

      const data = await response.json();

      if (!data.ok) {
        throw new Error(
          data.description || 'Telegram polling failed'
        );
      }

      for (const update of data.result) {
        offset = update.update_id + 1;

        // Start command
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

        // Channel video collection
        const post = update.channel_post;

        if (post?.video) {
          const videoId = String(post.message_id);

          const alreadyExists = channelVideos.some(
            video => video.id === videoId
          );

          if (!alreadyExists) {
            const thumbnailFileId =
              post.video.thumbnail?.file_id ||
              post.video.thumb?.file_id ||
              null;

            channelVideos.push({
              id: videoId,
              title: post.caption || `Video ${videoId}`,
              fileId: post.video.file_id,
              thumbnailFileId,
              date: post.date
            });

            console.log(
              'New channel video saved:',
              videoId
            );
          }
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

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startBot();
});
