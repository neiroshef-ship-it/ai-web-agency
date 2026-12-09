/**
 * Приём заявки с формы на главной.
 *
 * Переменные окружения в Vercel:
 *   TELEGRAM_BOT_TOKEN — токен бота из @BotFather
 *   TELEGRAM_CHAT_ID   — id чата или канала, куда слать заявки
 *
 * Если переменные не заданы, функция отвечает 503, и форма
 * автоматически предлагает отправить письмо через почтовую программу.
 */

const recent = new Map();
const WINDOW_MS = 60_000;
const LIMIT = 5;

function rateLimited(ip) {
    const now = Date.now();
    const hits = (recent.get(ip) || []).filter(time => now - time < WINDOW_MS);
    hits.push(now);
    recent.set(ip, hits);
    if (recent.size > 5000) recent.clear();
    return hits.length > LIMIT;
}

const clean = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export default async function handler(request, response) {
    if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST');
        return response.status(405).json({ ok: false, reason: 'method' });
    }

    const ip = (request.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    if (rateLimited(ip)) {
        return response.status(429).json({ ok: false, reason: 'rate_limited' });
    }

    let body = request.body;
    if (typeof body === 'string') {
        try {
            body = JSON.parse(body || '{}');
        } catch {
            return response.status(400).json({ ok: false, reason: 'validation' });
        }
    }
    body = body || {};
    const company = clean(body.company, 100);
    const contact = clean(body.contact, 120);
    const task = clean(body.task, 1500);

    if (!company || !task) {
        return response.status(400).json({ ok: false, reason: 'validation' });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) {
        return response.status(503).json({ ok: false, reason: 'not_configured' });
    }

    const text = [
        'Новая заявка с сайта',
        '',
        `Компания: ${company}`,
        `Контакт: ${contact || 'не указан'}`,
        '',
        `Задача:\n${task}`
    ].join('\n');

    try {
        const telegram = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true })
        });
        if (!telegram.ok) {
            const info = await telegram.json().catch(() => ({}));
            console.error('Telegram delivery failed:', info.description || telegram.status);
            return response.status(502).json({ ok: false, reason: 'delivery', detail: String(info.description || 'telegram_error').slice(0, 200) });
        }
        return response.status(200).json({ ok: true });
    } catch (error) {
        console.error('Telegram request failed:', error.message);
        return response.status(502).json({ ok: false, reason: 'delivery' });
    }
}
