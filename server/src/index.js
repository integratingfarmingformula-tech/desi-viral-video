import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import { pool } from './db.js';

import {
  recordAdCompletion,
  getAdCompletionCount
} from './store.js';

import {
  sendVideoToTelegram,
  deleteTelegramMessage
} from './telegram.js';

import adminRouter, {
  recordAdminAdView,
  recordAdminUnlock
} from './admin.js';

const app = express();

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json());

app.use('/api/admin', adminRouter);

const PORT = process.env.PORT || 3000;
const REQUIRED_ADS = 3;
const DELETE_AFTER_MS = 30 * 60 * 1000;
const MINI_APP_URL = 'https://desi-viral-video-theta.vercel.app/';

function normalizeTitle(title) {
  return String(title || '').trim().toLowerCase();
}

async function telegramRequest(token, method, body) {
  const response = await fetch(
    `https://api.telegram.org/bot${token}/${method}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    }
  );

  const data = await response.json();

  if (!data.ok) {
    throw new Error(data.description || `${method} failed`);
  }

  return data.result;
}

async function botSendMessage(token, chatId, text) {
  return telegramRequest(token, 'sendMessage', {
    chat_id: chatId,
    text
  });
}

async function botSendPhoto(token, chatId, photo, caption, videoId) {
  return telegramRequest(token, 'sendPhoto', {
    chat_id: chatId,
    photo,
    caption,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: '▶️ Play Video',
            web_app: {
              url: `${MINI_APP_URL}?video=${encodeURIComponent(videoId)}`
            }
          }
        ]
      ]
    }
  });
}

// =====================================
// PERMANENT VIDEO AUTO DELETE WORKER
// =====================================

let deletionWorkerRunning = false;

async function processDueDeletions() {
  if (deletionWorkerRunning) return;

  deletionWorkerRunning = true;

  try {
    const result = await pool.query(`
      SELECT id, chat_id, message_id
      FROM scheduled_deletions
      WHERE delete_at <= NOW()
      ORDER BY delete_at ASC
      LIMIT 50
    `);

    for (const item of result.rows) {
      try {
        await deleteTelegramMessage(
          item.chat_id,
          Number(item.message_id)
        );

        await pool.query(
          `DELETE FROM scheduled_deletions WHERE id = $1`,
          [item.id]
        );

        console.log(
          `Scheduled video message deleted: ${item.message_id}`
        );

      } catch (error) {
        console.error(
          `Scheduled deletion failed for ${item.message_id}:`,
          error.message
        );

        await pool.query(
          `
          UPDATE scheduled_deletions
          SET
            attempts = attempts + 1,
            last_error = $2,
            delete_at = NOW() + INTERVAL '1 minute'
          WHERE id = $1
          `,
          [item.id, String(error.message).slice(0, 1000)]
        );
      }
    }

  } catch (error) {
    console.error(
      'Deletion worker database error:',
      error.message
    );

  } finally {
    deletionWorkerRunning = false;
  }
}

function startDeletionWorker() {
  console.log('Permanent video deletion worker started');

  processDueDeletions();

  setInterval(() => {
    processDueDeletions();
  }, 15000);
}

// Health check
app.get('/health', (req, res) => {
  res.json({
    ok: true,
    app: 'Desi Viral Video BD'
  });
});

// Get videos from PostgreSQL
app.get('/api/videos', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, title, video_date, thumbnail_file_id
      FROM videos
      ORDER BY video_date DESC NULLS LAST
    `);

    res.json({
      ok: true,
      videos: result.rows.map(video => ({
        id: video.id,
        title: video.title,
        date: video.video_date,
        thumbnailUrl: video.thumbnail_file_id
          ? `${req.protocol}://${req.get('host')}/api/videos/${encodeURIComponent(video.id)}/thumbnail`
          : null
      }))
    });

  } catch (error) {
    console.error('Video list error:', error.message);

    res.status(500).json({
      error: 'Could not load videos'
    });
  }
});

// Get thumbnail from Telegram
app.get('/api/videos/:id/thumbnail', async (req, res) => {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;

    if (!token) {
      return res.status(503).send('Bot token missing');
    }

    const result = await pool.query(
      `SELECT thumbnail_file_id
       FROM videos
       WHERE id = $1`,
      [req.params.id]
    );

    const thumbnailFileId = result.rows[0]?.thumbnail_file_id;

    if (!thumbnailFileId) {
      return res.status(404).send('Thumbnail not found');
    }

    const fileResponse = await fetch(
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(thumbnailFileId)}`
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

    res.setHeader(
      'Cache-Control',
      'no-cache, no-store, must-revalidate'
    );

    return res.send(imageBuffer);

  } catch (error) {
    console.error('Thumbnail error:', error.message);
    return res.status(500).send('Thumbnail loading failed');
  }
});

// Record completed ad
app.post('/api/ads/complete', async (req, res) => {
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

  try {
    const completedAds = await recordAdCompletion(
      String(userId),
      String(videoId)
    );

    await recordAdminAdView();

    return res.json({
      completedAds,
      requiredAds: REQUIRED_ADS,
      unlocked: completedAds >= REQUIRED_ADS
    });

  } catch (error) {
    console.error('Ad completion error:', error.message);

    return res.status(500).json({
      error: 'Could not save ad statistics'
    });
  }
});

// Deliver video and save permanent deletion schedule
app.post('/api/videos/deliver', async (req, res) => {
  const { userId, videoId, chatId } = req.body;

  if (!userId || !videoId || !chatId) {
    return res.status(400).json({
      error: 'Missing required information'
    });
  }

  try {
    const count = await getAdCompletionCount(
      String(userId),
      String(videoId)
    );

    if (count < REQUIRED_ADS) {
      return res.status(403).json({
        error: 'Complete 3 ads first'
      });
    }

    const result = await pool.query(
      `SELECT id, title, file_id
       FROM videos
       WHERE id = $1`,
      [String(videoId)]
    );

    const video = result.rows[0];

    if (!video) {
      return res.status(404).json({
        error: 'Video not found'
      });
    }

    // Send video to Telegram
    const message = await sendVideoToTelegram(
      chatId,
      video.file_id,
      'আপনার ভিডিও প্রস্তুত! ৩০ মিনিট পর ভিডিওটি মুছে যাবে।'
    );

    // Save deletion schedule permanently in PostgreSQL
    try {
      await pool.query(
        `
        INSERT INTO scheduled_deletions (
          chat_id,
          message_id,
          delete_at
        )
        VALUES (
          $1,
          $2,
          NOW() + INTERVAL '30 minutes'
        )
        ON CONFLICT (chat_id, message_id)
        DO UPDATE SET
          delete_at = EXCLUDED.delete_at,
          attempts = 0,
          last_error = NULL
        `,
        [
          String(chatId),
          message.message_id
        ]
      );

    } catch (scheduleError) {
      console.error(
        'Could not save deletion schedule:',
        scheduleError.message
      );

      // Avoid leaving an unscheduled video message
      try {
        await deleteTelegramMessage(
          chatId,
          message.message_id
        );
      } catch (cleanupError) {
        console.error(
          'Emergency video cleanup failed:',
          cleanupError.message
        );
      }

      throw scheduleError;
    }

    try {
      await recordAdminUnlock();
    } catch (statsError) {
      console.error(
        'Admin unlock statistics error:',
        statsError.message
      );
    }

    // Wake the worker to check scheduled tasks
    processDueDeletions();

    return res.json({
      ok: true,
      messageId: message.message_id,
      deleteAfterMinutes: 30,
      deletionScheduled: true
    });

  } catch (error) {
    console.error('Video delivery error:', error.message);

    return res.status(500).json({
      error: 'Video delivery failed'
    });
  }
});

// Telegram bot
async function startBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const adminId = String(
    process.env.ADMIN_TELEGRAM_ID || ''
  );

  if (!token) {
    console.log('Telegram bot token is missing');
    return;
  }

  if (!adminId) {
    console.log('ADMIN_TELEGRAM_ID is missing');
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
        throw new Error(data.description || 'Polling failed');
      }

      for (const update of data.result) {
        offset = update.update_id + 1;

        const message = update.message;

        // Save users when they press /start
        if (message?.text?.startsWith('/start')) {
          const user = message.from;

          if (user && message.chat) {
            await pool.query(
              `
              INSERT INTO bot_users (
                user_id,
                chat_id,
                first_name,
                username
              )
              VALUES ($1, $2, $3, $4)
              ON CONFLICT (user_id)
              DO UPDATE SET
                chat_id = EXCLUDED.chat_id,
                first_name = EXCLUDED.first_name,
                username = EXCLUDED.username
              `,
              [
                String(user.id),
                String(message.chat.id),
                user.first_name || null,
                user.username || null
              ]
            );
          }

          await botSendMessage(
            token,
            message.chat.id,
            'স্বাগতম! Desi Viral Video BD-তে আপনাকে স্বাগতম। নতুন ভিডিওর Thumbnail এখানে দেখতে পাবেন।'
          );

          continue;
        }

        // ADMIN THUMBNAIL UPLOAD AND BROADCAST
        if (message?.photo?.length) {
          const senderId = String(message.from?.id || '');

          if (!adminId || senderId !== adminId) {
            console.log('Unauthorized thumbnail upload ignored');
            continue;
          }

          const photoCaption = normalizeTitle(
            message.caption
          );

          if (!photoCaption) {
            await botSendMessage(
              token,
              message.chat.id,
              '⚠️ ছবির Caption-এ ভিডিওর সম্পূর্ণ নাম লিখে আবার পাঠান।'
            );
            continue;
          }

          const largestPhoto =
            message.photo[message.photo.length - 1];

          const matchingVideo = await pool.query(
            `
            SELECT id, title
            FROM videos
            WHERE LOWER(TRIM(title)) = $1
            LIMIT 1
            `,
            [photoCaption]
          );

          if (matchingVideo.rows.length === 0) {
            await botSendMessage(
              token,
              message.chat.id,
              '❌ এই নামে কোনো ভিডিও Database-এ পাওয়া যায়নি। ভিডিওর নাম ঠিক করে আবার পাঠান।'
            );
            continue;
          }

          const video = matchingVideo.rows[0];

          await pool.query(
            `
            UPDATE videos
            SET thumbnail_file_id = $1
            WHERE id = $2
            `,
            [largestPhoto.file_id, video.id]
          );

          const usersResult = await pool.query(
            `SELECT user_id, chat_id FROM bot_users`
          );

          let sentCount = 0;
          let failedCount = 0;

          for (const user of usersResult.rows) {
            try {
              await botSendPhoto(
                token,
                user.chat_id,
                largestPhoto.file_id,
                `🆕 নতুন ভিডিও আপলোড হয়েছে!\n\n🎬 ভিডিও: ${video.title}`,
                video.id
              );

              sentCount++;

            } catch (sendError) {
              failedCount++;

              console.error(
                `Thumbnail send failed for user ${user.user_id}:`,
                sendError.message
              );
            }
          }

          await botSendMessage(
            token,
            message.chat.id,
            `✅ Thumbnail সফলভাবে যুক্ত হয়েছে!\n\nভিডিও: ${video.title}\n\n📢 সফলভাবে পাঠানো হয়েছে: ${sentCount} জনকে\n❌ পাঠানো যায়নি: ${failedCount} জনকে`
          );

          console.log(
            'Thumbnail updated and broadcast:',
            video.title,
            'Sent:',
            sentCount
          );

          continue;
        }

        // Channel posts
        const post = update.channel_post;

        if (!post) continue;

        // Save channel video in PostgreSQL
        if (post.video) {
          const videoId = String(post.message_id);
          const title =
            post.caption?.trim() || `Video ${videoId}`;

          const thumbnailFileId =
            post.video.thumbnail?.file_id ||
            post.video.thumb?.file_id ||
            null;

          await pool.query(
            `
            INSERT INTO videos (
              id,
              title,
              file_id,
              thumbnail_file_id,
              video_date
            )
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (id)
            DO UPDATE SET
              title = EXCLUDED.title,
              file_id = EXCLUDED.file_id,
              video_date = EXCLUDED.video_date
            `,
            [
              videoId,
              title,
              post.video.file_id,
              thumbnailFileId,
              post.date
            ]
          );

          console.log(
            'Video saved in PostgreSQL:',
            title
          );
        }

        // Channel custom thumbnail support
        if (post.photo?.length) {
          const photoCaption = normalizeTitle(
            post.caption
          );

          if (!photoCaption) {
            console.log(
              'Custom photo needs a matching caption'
            );
            continue;
          }

          
const matchingVideo = await pool.query(
  `
  SELECT id, title
  FROM videos
  WHERE LOWER(TRIM(title)) = $1
  LIMIT 1
  `,
  [photoCaption]
);

if (matchingVideo.rows.length === 0) {
  console.log('No matching video found:', post.caption);
  continue;
}

const video = matchingVideo.rows[0];
const largestPhoto = post.photo[post.photo.length - 1];

await pool.query(
  `
  UPDATE videos
  SET thumbnail_file_id = $1
  WHERE id = $2
  `,
  [largestPhoto.file_id, video.id]
);

console.log('Channel thumbnail updated:', video.title);
}
}
} catch (error) {
  console.error('Bot polling error:', error.message);

  await new Promise(resolve => setTimeout(resolve, 5000));
}
}
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startDeletionWorker();
  startBot();
});
