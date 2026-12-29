export async function sendVideoToTelegram(
  chatId,
  telegramFileId,
  caption = 'Your video is ready!'
) {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    throw new Error('Telegram bot token is missing');
  }

  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendVideo`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        chat_id: chatId,
        video: telegramFileId,
        caption
      })
    }
  );

  const data = await response.json();

  if (!response.ok || !data.ok) {
    throw new Error(data.description || 'Video delivery failed');
  }

  return data.result;
}

export async function deleteTelegramMessage(chatId, messageId) {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  const response = await fetch(
    `https://api.telegram.org/bot${token}/deleteMessage`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId
      })
    }
  );

  const data = await response.json();

  if (!response.ok || !data.ok) {
    throw new Error(data.description || 'Video deletion failed');
  }

  return data;
}
