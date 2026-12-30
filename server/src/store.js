
import { pool } from './db.js';

const REQUIRED_ADS = 3;

export async function recordAdCompletion(userId, videoId) {
  const result = await pool.query(
    `
    INSERT INTO ad_completions
      (user_id, video_id, completed_ads)
    VALUES ($1, $2, 1)
    ON CONFLICT (user_id, video_id)
    DO UPDATE SET
      completed_ads = LEAST(
        ad_completions.completed_ads + 1,
        $3
      )
    RETURNING completed_ads
    `,
    [String(userId), String(videoId), REQUIRED_ADS]
  );

  return result.rows[0].completed_ads;
}

export async function getAdCompletionCount(userId, videoId) {
  const result = await pool.query(
    `
    SELECT completed_ads
    FROM ad_completions
    WHERE user_id = $1 AND video_id = $2
    `,
    [String(userId), String(videoId)]
  );

  return result.rows[0]?.completed_ads || 0;
}
