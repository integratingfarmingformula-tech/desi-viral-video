
import express from 'express';
import crypto from 'node:crypto';
import { pool } from './db.js';

const router = express.Router();

// Save ad view in PostgreSQL
export async function recordAdminAdView() {
  await pool.query(`
    INSERT INTO admin_stats (stat_date, ad_views, unlocks)
    VALUES (CURRENT_DATE, 1, 0)
    ON CONFLICT (stat_date)
    DO UPDATE SET ad_views = admin_stats.ad_views + 1
  `);
}

// Save video unlock in PostgreSQL
export async function recordAdminUnlock() {
  await pool.query(`
    INSERT INTO admin_stats (stat_date, ad_views, unlocks)
    VALUES (CURRENT_DATE, 0, 1)
    ON CONFLICT (stat_date)
    DO UPDATE SET unlocks = admin_stats.unlocks + 1
  `);
}

// Admin password verification
function checkAdminPassword(req, res, next) {
  const savedPassword = process.env.ADMIN_PASSWORD;
  const providedPassword = req.headers['x-admin-password'];

  if (!savedPassword) {
    return res.status(503).json({
      error: 'ADMIN_PASSWORD is not configured'
    });
  }

  if (typeof providedPassword !== 'string') {
    return res.status(401).json({
      error: 'Unauthorized'
    });
  }

  const saved = Buffer.from(savedPassword);
  const provided = Buffer.from(providedPassword);

  if (
    saved.length !== provided.length ||
    !crypto.timingSafeEqual(saved, provided)
  ) {
    return res.status(401).json({
      error: 'Wrong admin password'
    });
  }

  next();
}

// Dashboard statistics
router.get('/stats', checkAdminPassword, async (req, res) => {
  try {
    const total = await pool.query(`
      SELECT
        COALESCE(SUM(ad_views), 0)::int AS "adViews",
        COALESCE(SUM(unlocks), 0)::int AS "unlocks"
      FROM admin_stats
    `);

    const today = await pool.query(`
      SELECT
        COALESCE(ad_views, 0)::int AS "adViews",
        COALESCE(unlocks, 0)::int AS "unlocks"
      FROM admin_stats
      WHERE stat_date = CURRENT_DATE
    `);

    res.json({
      ok: true,
      adViews: total.rows[0].adViews,
      unlocks: total.rows[0].unlocks,
      today: today.rows[0] || {
        adViews: 0,
        unlocks: 0
      },
      actualEarnings: null,
      earningsNote: 'Connect Monetag reports to show actual earnings.',
      dailyGoal: 50
    });

  } catch (error) {
    console.error('Admin stats error:', error.message);

    res.status(500).json({
      error: 'Could not load dashboard statistics'
    });
  }
});

export default router;
