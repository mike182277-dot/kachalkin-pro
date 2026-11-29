// Единый приём заявок с сайтов → Telegram. Cloudflare Worker, без хранилищ.
//
// Переменные воркера (Settings → Variables and Secrets), в коде их нет:
//   TG_TOKEN          секрет, токен бота, который присылает заявки
//   TG_CHAT_ID        чат, куда приходят заявки
//   TILDA_KEY         секрет, любая длинная строка: ключ для вебхука Tilda
//   TG_WEBHOOK_SECRET секрет, необязателен: включает переписку через бота (кнопка «Написать»).
//                     Не задавать, если у бота уже есть свой обработчик (например, бот-секретарь).

// Сайты, с которых принимаются заявки: адрес → пометка в сообщении.
const SITES = {
  'https://kachalkin.pro': 'kachalkin.pro · стратсессии',
  'https://www.kachalkin.pro': 'kachalkin.pro · стратсессии',
  'https://mike182277-dot.github.io': 'kachalkin.pro · предпросмотр',
  'https://kachalkin.com': 'kachalkin.com · клиентоцентричность',
  'https://www.kachalkin.com': 'kachalkin.com · клиентоцентричность',
};
// Пометки для вебхука Tilda (?site=com) и для кнопки «Написать» (t.me/бот?start=pro).
const TAGS = {
  pro: 'kachalkin.pro · стратсессии',
  com: 'kachalkin.com · клиентоцентричность',
  club: 'club88.tech · клуб',
};
// Служебные поля Tilda, которые в сообщение не попадают.
const SKIP = /^(tranid|formid|formname|cookies|key|test|site|hp|form-spec-comments|tildaspec-.*)$/i;

const clean = (v, n = 600) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const json = (o, status = 200, h = {}) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...h } });
const now = () =>
  new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', dateStyle: 'short', timeStyle: 'short' }).format(new Date()) + ' МСК';

async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error('telegram ' + r.status);
  return r.json();
}
const notify = (env, text) =>
  tg(env, 'sendMessage', { chat_id: env.TG_CHAT_ID, text: text.slice(0, 4000), disable_web_page_preview: true });

function leadText(label, subject, fields, page) {
  const lines = ['Заявка · ' + label, ''];
  if (subject) lines.push(clean(subject, 200), '');
  let n = 0;
  for (const [k, v] of Object.entries(fields || {})) {
    if (n >= 15 || SKIP.test(k) || clean(v) === '') continue;
    lines.push(clean(k, 40) + ': ' + clean(v));
    n++;
  }
  if (!n) return null;
  if (page) lines.push('', 'Страница: ' + clean(page, 300));
  lines.push(now());
  return lines.join('\n');
}

// Форма на своём сайте: браузер шлёт JSON {subject, fields, page, hp}.
async function fromSite(req, env) {
  const origin = req.headers.get('Origin') || '';
  const label = SITES[origin];
  const cors = { 'Access-Control-Allow-Origin': label ? origin : 'null', Vary: 'Origin' };
  if (req.method === 'OPTIONS')
    return new Response(null, {
      status: 204,
      headers: { ...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' },
    });
  if (!label) return json({ success: false, message: 'origin' }, 403, cors);
  let d;
  try {
    d = JSON.parse((await req.text()).slice(0, 20000));
  } catch (e) {
    return json({ success: false, message: 'format' }, 400, cors);
  }
  if (clean(d.hp)) return json({ success: true }, 200, cors); // ловушка: боту отвечаем «ок», в Telegram не шлём
  const text = leadText(label, d.subject, d.fields, d.page);
  if (!text) return json({ success: false, message: 'empty' }, 400, cors);
  await notify(env, text);
  return json({ success: true }, 200, cors);
}

// Вебхук Tilda: адрес вида …/tilda?site=com&key=TILDA_KEY
async function fromTilda(req, env, url) {
  const ct = req.headers.get('Content-Type') || '';
  let f = {};
  try {
    if (ct.includes('json')) f = await req.json();
    else for (const [k, v] of await req.formData()) f[k] = typeof v === 'string' ? v : '';
  } catch (e) {}
  const key = url.searchParams.get('key') || req.headers.get('X-Api-Key') || f.key || '';
  if (!env.TILDA_KEY || key !== env.TILDA_KEY) return new Response('forbidden', { status: 403 });
  if (f.test === 'test') return new Response('ok'); // проверка при подключении вебхука
  const label = TAGS[url.searchParams.get('site')] || 'Tilda';
  const text = leadText(label, f.formname ? 'Форма: ' + f.formname : '', f, '');
  if (text) await notify(env, text);
  return new Response('ok');
}

// Переписка через бота: посетитель пишет боту, сообщение приходит владельцу;
// владелец отвечает на него «Ответить», ответ уходит посетителю от имени бота.
async function fromTelegram(req, env) {
  if (!env.TG_WEBHOOK_SECRET || req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.TG_WEBHOOK_SECRET)
    return new Response('forbidden', { status: 403 });
  const m = (await req.json()).message;
  if (!m || !m.chat || m.chat.type !== 'private') return new Response('ok');
  try {
    if (String(m.chat.id) === String(env.TG_CHAT_ID)) {
      const src = m.reply_to_message && (m.reply_to_message.text || m.reply_to_message.caption || '');
      const id = src && (src.match(/#id(\d+)/) || [])[1];
      if (id) await tg(env, 'copyMessage', { chat_id: id, from_chat_id: m.chat.id, message_id: m.message_id });
      else if (!/^\//.test(m.text || ''))
        await notify(env, 'Чтобы ответить посетителю, нажмите «Ответить» на его сообщении с меткой #id.');
      return new Response('ok');
    }
    const who = clean([m.from.first_name, m.from.last_name].filter(Boolean).join(' '), 80) +
      (m.from.username ? ' @' + m.from.username : '') + ' #id' + m.chat.id;
    const start = (m.text || '').match(/^\/start(?:\s+(\w+))?/);
    if (start) {
      await notify(env, 'Новый диалог · ' + (TAGS[start[1]] || 'без пометки сайта') + '\n' + who + '\n' + now());
      await tg(env, 'sendMessage', { chat_id: m.chat.id, text: 'Здравствуйте! Напишите здесь вашу задачу или вопрос. Михаил ответит лично в течение рабочего дня.' });
    } else if (m.text) {
      await notify(env, 'Сообщение · ' + who + '\n\n' + m.text);
    } else {
      await notify(env, 'Сообщение · ' + who + ' (вложение ниже)');
      await tg(env, 'copyMessage', { chat_id: env.TG_CHAT_ID, from_chat_id: m.chat.id, message_id: m.message_id });
    }
  } catch (e) {}
  return new Response('ok'); // Telegram всегда получает «ок», иначе будет слать повторно
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (url.pathname === '/tilda' && req.method === 'POST') return await fromTilda(req, env, url);
      if (url.pathname === '/tg' && req.method === 'POST') return await fromTelegram(req, env);
      // Один раз открыть в браузере …/setup?key=TG_WEBHOOK_SECRET, чтобы включить переписку через бота.
      if (url.pathname === '/setup' && env.TG_WEBHOOK_SECRET && url.searchParams.get('key') === env.TG_WEBHOOK_SECRET)
        return json(await tg(env, 'setWebhook', { url: url.origin + '/tg', secret_token: env.TG_WEBHOOK_SECRET, allowed_updates: ['message'] }));
      if (url.pathname === '/' && (req.method === 'POST' || req.method === 'OPTIONS')) return await fromSite(req, env);
      return new Response('not found', { status: 404 });
    } catch (e) {
      const origin = req.headers.get('Origin') || '';
      return json({ success: false, message: 'server' }, 502, SITES[origin] ? { 'Access-Control-Allow-Origin': origin } : {});
    }
  },
};
