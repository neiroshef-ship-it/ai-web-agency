import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/lead.js';

function mockResponse() {
    const res = {
        statusCode: 200,
        headers: {},
        body: undefined,
        setHeader(name, value) { res.headers[name] = value; },
        status(code) { res.statusCode = code; return res; },
        json(payload) { res.body = payload; return res; },
        end() { res.ended = true; return res; }
    };
    return res;
}

const validBody = extra => ({
    name: 'Иван',
    company: 'ООО «Тест»',
    contact: 'test@example.com',
    service: 'Лендинг',
    budget: '10 000–25 000 ₽',
    task: 'Нужен сайт для записи клиентов',
    ...extra
});

const ips = {
    method: '10.0.0.1', json: '10.0.0.2', empty: '10.0.0.3', contact: '10.0.0.4',
    task: '10.0.0.5', env: '10.0.0.6', ok: '10.0.0.7', honeypot: '10.0.0.8',
    fail: '10.0.0.9', limit: '10.0.0.10', trim: '10.0.0.11'
};

function request(ip, overrides = {}) {
    return {
        method: 'POST',
        headers: { 'x-forwarded-for': ip },
        body: validBody(overrides.body),
        ...overrides.request
    };
}

test('не-POST → 405 и заголовок Allow', async () => {
    const res = mockResponse();
    await handler({ method: 'GET', headers: { 'x-forwarded-for': ips.method } }, res);
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.Allow, 'POST');
    assert.equal(res.body.reason, 'method');
});

test('невалидный JSON → 400', async () => {
    const res = mockResponse();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': ips.json }, body: '{oops' }, res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.reason, 'validation');
});

test('пустое тело → 400', async () => {
    const res = mockResponse();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': ips.empty }, body: {} }, res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.reason, 'validation');
});

test('без контакта → 400', async () => {
    const res = mockResponse();
    await handler(request(ips.contact, { body: { contact: '' } }), res);
    assert.equal(res.statusCode, 400);
});

test('без задачи → 400', async () => {
    const res = mockResponse();
    await handler(request(ips.task, { body: { task: '   ' } }), res);
    assert.equal(res.statusCode, 400);
});

test('нет переменных окружения → 503', async () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
    const res = mockResponse();
    await handler(request(ips.env), res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.reason, 'not_configured');
});

test('успешная отправка → 200 и все поля в тексте', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    const calls = [];
    const original = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
        calls.push({ url, options });
        return { ok: true, json: async () => ({}) };
    };
    try {
        const res = mockResponse();
        await handler(request(ips.ok), res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.ok, true);
        assert.equal(calls.length, 1);
        const text = JSON.parse(calls[0].options.body).text;
        assert.match(text, /Иван/);
        assert.match(text, /ООО «Тест»/);
        assert.match(text, /test@example\.com/);
        assert.match(text, /Лендинг/);
        assert.match(text, /10 000–25 000 ₽/);
        assert.match(text, /Нужен сайт для записи клиентов/);
    } finally {
        globalThis.fetch = original;
    }
});

test('скрытое поле заполнено → 200 без отправки', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    let called = false;
    const original = globalThis.fetch;
    globalThis.fetch = async () => { called = true; return { ok: true, json: async () => ({}) }; };
    try {
        const res = mockResponse();
        await handler(request(ips.honeypot, { body: { website: 'spam' } }), res);
        assert.equal(res.statusCode, 200);
        assert.equal(called, false);
    } finally {
        globalThis.fetch = original;
    }
});

test('ошибка Telegram → 502', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    const original = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: false, json: async () => ({ description: 'Forbidden' }) });
    try {
        const res = mockResponse();
        await handler(request(ips.fail), res);
        assert.equal(res.statusCode, 502);
        assert.equal(res.body.reason, 'delivery');
    } finally {
        globalThis.fetch = original;
    }
});

test('шестой запрос с одного IP → 429', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    const original = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
    try {
        const codes = [];
        for (let i = 0; i < 6; i += 1) {
            const res = mockResponse();
            await handler(request(ips.limit), res);
            codes.push(res.statusCode);
        }
        assert.deepEqual(codes.slice(0, 5), [200, 200, 200, 200, 200]);
        assert.equal(codes[5], 429);
    } finally {
        globalThis.fetch = original;
    }
});

test('OPTIONS с домена сайта → 204 и CORS-заголовки', async () => {
    const res = mockResponse();
    await handler({ method: 'OPTIONS', headers: { origin: 'https://www.aiwebagency.ru' } }, res);
    assert.equal(res.statusCode, 204);
    assert.equal(res.ended, true);
    assert.equal(res.headers['Access-Control-Allow-Origin'], 'https://www.aiwebagency.ru');
    assert.equal(res.headers['Access-Control-Allow-Methods'], 'POST, OPTIONS');
    assert.equal(res.headers['Access-Control-Allow-Headers'], 'Content-Type');
    assert.equal(res.headers.Vary, 'Origin');
});

test('OPTIONS с чужого домена не получает Allow-Origin', async () => {
    const res = mockResponse();
    await handler({ method: 'OPTIONS', headers: { origin: 'https://evil.example' } }, res);
    assert.equal(res.statusCode, 204);
    assert.equal(res.headers['Access-Control-Allow-Origin'], undefined);
});

test('POST с домена сайта получает CORS-заголовок', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    const original = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
    try {
        const res = mockResponse();
        await handler(request(ips.trim, { request: { headers: { 'x-forwarded-for': ips.trim, origin: 'https://www.aiwebagency.ru' } } }), res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.headers['Access-Control-Allow-Origin'], 'https://www.aiwebagency.ru');
        assert.equal(res.headers.Vary, 'Origin');
    } finally {
        globalThis.fetch = original;
    }
});

test('POST с чужого домена не получает CORS-заголовок', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    const original = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
    try {
        const res = mockResponse();
        await handler(request('10.0.0.12', { request: { headers: { 'x-forwarded-for': '10.0.0.12', origin: 'https://evil.example' } } }), res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.headers['Access-Control-Allow-Origin'], undefined);
    } finally {
        globalThis.fetch = original;
    }
});

test('пробелы в полях нормализуются', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'token';
    process.env.TELEGRAM_CHAT_ID = '123';
    let sent = '';
    const original = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
        sent = JSON.parse(options.body).text;
        return { ok: true, json: async () => ({}) };
    };
    try {
        const res = mockResponse();
        await handler(request(ips.trim, { body: { name: '  Иван   Петров ', task: '  Строка\n\n\n\nвторая  ' } }), res);
        assert.equal(res.statusCode, 200);
        assert.match(sent, /Имя: Иван Петров/);
        assert.match(sent, /Строка\n\nвторая/);
    } finally {
        globalThis.fetch = original;
    }
});
