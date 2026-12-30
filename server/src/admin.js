import express from 'express';
import crypto from 'node:crypto';

const router = express.Router();

// Temporary in-memory statistics.
// এগুলো সার্ভার restart হলে reset হবে।
const stats = {
  adViews: 0,
  unlocks: 0
};

export function recordAdminAdView() {
  stats.adViews += 1;
}

export function recordAdminUnlock() {
  stats.unlocks += 1;
}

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

router.get('/stats', checkAdminPassword, (req, res) => {
  res.json({
    ok: true,
    adViews: stats.adViews,
    unlocks: stats.unlocks,
    actualEarnings: null,
    earningsNote: 'Connect Monetag reports to show actual earnings.',
    dailyGoal: 50
  });
});

export default router;

