
import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

export async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      file_id TEXT NOT NULL,
      thumbnail_file_id TEXT,
      video_date BIGINT
    );

    CREATE TABLE IF NOT EXISTS ad_completions (
      user_id TEXT NOT NULL,
      video_id TEXT NOT NULL,
      completed_ads INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, video_id)
    );

    CREATE TABLE IF NOT EXISTS admin_stats (
      stat_date DATE PRIMARY KEY,
      ad_views INTEGER NOT NULL DEFAULT 0,
      unlocks INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS bot_users (
      user_id TEXT PRIMARY KEY,
      chat_id TEXT NOT NULL,
      first_name TEXT,
      username TEXT,
      joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS scheduled_deletions (
      id BIGSERIAL PRIMARY KEY,
      chat_id TEXT NOT NULL,
      message_id BIGINT NOT NULL,
      delete_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT,
      UNIQUE (chat_id, message_id)
    );

    CREATE INDEX IF NOT EXISTS idx_scheduled_deletions_delete_at
    ON scheduled_deletions (delete_at);
  `);

  console.log('PostgreSQL database connected');
  console.log('Bot users table ready');
  console.log('Scheduled deletions table ready');
}
