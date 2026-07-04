type Env = {
  DB: D1Database
  ASSETS: Fetcher
  ADMIN_PASSWORD?: string
  SESSION_SECRET?: string
}

type MessageRow = {
  id: number
  public_id: string
  name: string
  contact: string
  content: string
  reply: string
  status: string
  created_at: string
  replied_at: string | null
}

const ADMIN_PATH = '/gj-admin-panel-2759'
const SESSION_COOKIE = 'gj_admin_session'
const DEFAULT_ANNOUNCEMENT = '微信号：gxl275938408\n手机号：15775801816'
const DEFAULT_BUSINESS = '麻将娱乐\n扑克牌娱乐\n天王洗衣'
const DEFAULT_CONTACT_URL = 'https://qm.qq.com/q/zPe75N4XrU'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === ADMIN_PATH) {
      return html(adminHtml(), { headers: securityHeaders() })
    }

    if (url.pathname.startsWith('/api/')) {
      return handleApi(request, env, url).catch((error) => {
        console.error(error)
        return json({ error: 'server_error' }, 500)
      })
    }

    return env.ASSETS.fetch(request)
  },
}

async function handleApi(request: Request, env: Env, url: URL) {
  await seedDefaults(env)

  if (request.method === 'GET' && url.pathname === '/api/public/bootstrap') {
    const settings = await getSettings(env)
    return json({
      announcement: settings.announcement,
      businessIntro: settings.business_intro,
      contactUrl: settings.contact_url,
    })
  }

  if (request.method === 'GET' && url.pathname === '/api/public/messages') {
    return json({ messages: await listPublicMessages(env) })
  }

  if (request.method === 'POST' && url.pathname === '/api/messages') {
    const body = await readJson(request)
    const name = limitText(body.name, 40).trim()
    const contact = limitText(body.contact, 80).trim()
    const content = limitText(body.content, 500).trim()

    if (!name || !content) {
      return json({ error: 'name_and_content_required' }, 400)
    }

    const publicId = crypto.randomUUID()
    await env.DB.prepare(
      'INSERT INTO messages (public_id, name, contact, content, status) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(publicId, name, contact, content, 'hidden')
      .run()

    const row = await env.DB.prepare('SELECT * FROM messages WHERE public_id = ?').bind(publicId).first<MessageRow>()
    return json(toPublicMessage(row!))
  }

  const publicMessageMatch = url.pathname.match(/^\/api\/messages\/([^/]+)$/)
  if (request.method === 'GET' && publicMessageMatch) {
    const row = await env.DB.prepare('SELECT * FROM messages WHERE public_id = ?')
      .bind(decodeURIComponent(publicMessageMatch[1]))
      .first<MessageRow>()

    if (!row) {
      return json({ error: 'not_found' }, 404)
    }

    return json(toPublicMessage(row))
  }

  if (request.method === 'POST' && url.pathname === '/api/admin/login') {
    const body = await readJson(request)
    const expected = env.ADMIN_PASSWORD || 'admin'
    const password = String(body.password || '')

    if (!timingSafeEqual(password, expected)) {
      return json({ error: 'invalid_login' }, 401)
    }

    const session = await createSession(env)
    return json(
      { ok: true },
      200,
      {
        'set-cookie': `${SESSION_COOKIE}=${session}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400`,
      },
    )
  }

  if (request.method === 'POST' && url.pathname === '/api/admin/logout') {
    return json(
      { ok: true },
      200,
      { 'set-cookie': `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0` },
    )
  }

  if (url.pathname.startsWith('/api/admin/') && !(await isAdmin(request, env))) {
    return json({ error: 'unauthorized' }, 401)
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/bootstrap') {
    const settings = await getSettings(env)
    const messages = await listMessages(env)
    return json({
      announcement: settings.announcement,
      businessIntro: settings.business_intro,
      contactUrl: settings.contact_url,
      messages,
    })
  }

  if (request.method === 'PUT' && url.pathname === '/api/admin/announcement') {
    const body = await readJson(request)
    const value = limitText(body.value, 500).trim() || DEFAULT_ANNOUNCEMENT
    await setSetting(env, 'announcement', value)
    return json({ announcement: value })
  }

  if (request.method === 'PUT' && url.pathname === '/api/admin/business') {
    const body = await readJson(request)
    const value = limitText(body.value, 500).trim() || DEFAULT_BUSINESS
    await setSetting(env, 'business_intro', value)
    return json({ businessIntro: value })
  }

  if (request.method === 'PUT' && url.pathname === '/api/admin/contact-url') {
    const body = await readJson(request)
    const value = normalizeContactUrl(limitText(body.value, 300).trim())
    await setSetting(env, 'contact_url', value)
    return json({ contactUrl: value })
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/messages') {
    return json({ messages: await listMessages(env) })
  }

  const replyMatch = url.pathname.match(/^\/api\/admin\/messages\/(\d+)\/reply$/)
  if (request.method === 'PATCH' && replyMatch) {
    const body = await readJson(request)
    const reply = limitText(body.reply, 500).trim()
    await env.DB.prepare(
      "UPDATE messages SET reply = ?, status = CASE WHEN ? = '' THEN status WHEN status = 'hidden' THEN 'hidden' ELSE 'replied' END, replied_at = CASE WHEN ? = '' THEN replied_at ELSE CURRENT_TIMESTAMP END WHERE id = ?",
    )
      .bind(reply, reply, reply, Number(replyMatch[1]))
      .run()
    return json({ ok: true })
  }

  const deleteMatch = url.pathname.match(/^\/api\/admin\/messages\/(\d+)$/)
  if (request.method === 'DELETE' && deleteMatch) {
    await env.DB.prepare('DELETE FROM messages WHERE id = ?').bind(Number(deleteMatch[1])).run()
    return json({ ok: true })
  }

  const statusMatch = url.pathname.match(/^\/api\/admin\/messages\/(\d+)\/status$/)
  if (request.method === 'PATCH' && statusMatch) {
    const body = await readJson(request)
    const status = String(body.status || '')
    if (!['new', 'replied', 'hidden'].includes(status)) {
      return json({ error: 'invalid_status' }, 400)
    }
    await env.DB.prepare('UPDATE messages SET status = ? WHERE id = ?').bind(status, Number(statusMatch[1])).run()
    return json({ ok: true })
  }

  return json({ error: 'not_found' }, 404)
}

async function seedDefaults(env: Env) {
  await env.DB.prepare('INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)')
    .bind('announcement', DEFAULT_ANNOUNCEMENT)
    .run()
  await env.DB.prepare('INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)')
    .bind('business_intro', DEFAULT_BUSINESS)
    .run()
  await env.DB.prepare('INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)')
    .bind('contact_url', DEFAULT_CONTACT_URL)
    .run()
}

async function getSettings(env: Env) {
  const result = await env.DB.prepare('SELECT key, value FROM site_settings').all<{ key: string; value: string }>()
  const settings = Object.fromEntries(result.results.map((row) => [row.key, row.value]))
  return {
    announcement: settings.announcement || DEFAULT_ANNOUNCEMENT,
    business_intro: settings.business_intro || DEFAULT_BUSINESS,
    contact_url: settings.contact_url || DEFAULT_CONTACT_URL,
  }
}

async function setSetting(env: Env, key: string, value: string) {
  await env.DB.prepare(
    'INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP',
  )
    .bind(key, value)
    .run()
}

async function listMessages(env: Env) {
  const result = await env.DB.prepare('SELECT * FROM messages ORDER BY id DESC LIMIT 100').all<MessageRow>()
  return result.results.map(toAdminMessage)
}

async function listPublicMessages(env: Env) {
  const result = await env.DB.prepare(
    "SELECT * FROM messages WHERE status IN ('new', 'replied') ORDER BY id DESC LIMIT 100",
  ).all<MessageRow>()
  return result.results.map(toPublicListMessage)
}

function toPublicMessage(row: MessageRow) {
  return {
    publicId: row.public_id,
    name: row.name,
    contact: row.contact,
    content: row.content,
    reply: row.reply,
    status: row.status,
    createdAt: row.created_at,
    repliedAt: row.replied_at,
  }
}

function toAdminMessage(row: MessageRow) {
  return {
    id: row.id,
    ...toPublicMessage(row),
  }
}

function toPublicListMessage(row: MessageRow) {
  return {
    name: row.name,
    content: row.content,
    reply: row.reply,
    status: row.status,
    createdAt: row.created_at,
    repliedAt: row.replied_at,
  }
}

async function readJson(request: Request) {
  try {
    return (await request.json()) as Record<string, unknown>
  } catch {
    return {}
  }
}

function limitText(value: unknown, maxLength: number) {
  return String(value ?? '').slice(0, maxLength)
}

function normalizeContactUrl(value: string) {
  if (!value) return DEFAULT_CONTACT_URL
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.toString() : DEFAULT_CONTACT_URL
  } catch {
    return DEFAULT_CONTACT_URL
  }
}

function json(body: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...securityHeaders(),
      ...headers,
    },
  })
}

function html(body: string, init: ResponseInit = {}) {
  return new Response(body, {
    ...init,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      ...securityHeaders(),
      ...init.headers,
    },
  })
}

function securityHeaders() {
  return {
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'same-origin',
  }
}

async function createSession(env: Env) {
  const expiry = Math.floor(Date.now() / 1000) + 86400
  const nonce = crypto.randomUUID()
  const payload = `${expiry}.${nonce}`
  const signature = await hmac(payload, env.SESSION_SECRET || 'dev-session-secret')
  return `${payload}.${signature}`
}

async function isAdmin(request: Request, env: Env) {
  const cookie = request.headers.get('cookie') || ''
  const value = cookie
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1)

  if (!value) return false
  const [expiry, nonce, signature] = value.split('.')
  if (!expiry || !nonce || !signature || Number(expiry) < Math.floor(Date.now() / 1000)) return false
  const expected = await hmac(`${expiry}.${nonce}`, env.SESSION_SECRET || 'dev-session-secret')
  return timingSafeEqual(signature, expected)
}

async function hmac(value: string, secret: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function timingSafeEqual(a: string, b: string) {
  const left = new TextEncoder().encode(a)
  const right = new TextEncoder().encode(b)
  let diff = left.length ^ right.length
  const length = Math.max(left.length, right.length)
  for (let i = 0; i < length; i += 1) {
    diff |= (left[i] || 0) ^ (right[i] || 0)
  }
  return diff === 0
}

function adminHtml() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>苟姐茶坊后台</title>
  <style>
    :root { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif; color: #2f1716; background: #f4ead8; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; background: #f4ead8; }
    main { width: min(1120px, calc(100vw - 28px)); margin: 0 auto; padding: 22px 0 34px; }
    header { display: flex; justify-content: space-between; gap: 12px; align-items: center; margin-bottom: 16px; }
    h1 { margin: 0; font-size: 24px; }
    h2 { margin: 0 0 10px; font-size: 18px; }
    section, form { background: rgba(255,255,255,.76); border: 1px solid rgba(47,23,22,.12); border-radius: 8px; padding: 14px; box-shadow: 0 12px 30px rgba(47,23,22,.08); }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    label { display: grid; gap: 6px; font-size: 13px; font-weight: 700; }
    input, textarea, select { width: 100%; padding: 9px 10px; border: 1px solid rgba(47,23,22,.2); border-radius: 8px; font: inherit; background: #fffaf2; color: #2f1716; }
    textarea { min-height: 130px; resize: vertical; }
    button { min-height: 38px; padding: 0 13px; border: 0; border-radius: 8px; background: #3f6f4e; color: #fff; font: inherit; font-weight: 800; }
    button.secondary { background: #2f1716; }
    .login { max-width: 420px; margin: 12vh auto 0; display: grid; gap: 12px; }
    .stack { display: grid; gap: 14px; }
    .messages { display: grid; gap: 10px; }
    .message { display: grid; gap: 8px; padding: 12px; border: 1px solid rgba(47,23,22,.12); border-radius: 8px; background: #fffaf2; }
    .message__meta { display: flex; flex-wrap: wrap; gap: 8px 14px; color: #6b5139; font-size: 12px; }
    .message pre { margin: 0; white-space: pre-wrap; font: inherit; line-height: 1.5; }
    .message__actions { display: grid; grid-template-columns: 1fr auto auto auto; gap: 8px; align-items: start; }
    .status { min-height: 20px; margin: 8px 0; color: #6b5139; font-size: 13px; }
    [hidden] { display: none !important; }
    @media (max-width: 760px) { main { width: calc(100vw - 20px); padding-top: 14px; } .grid { grid-template-columns: 1fr; } .message__actions { grid-template-columns: 1fr; } header { align-items: flex-start; } }
  </style>
</head>
<body>
  <main>
    <form id="login" class="login">
      <h1>苟姐茶坊后台</h1>
      <label>管理员密码 <input id="password" type="password" autocomplete="current-password" required /></label>
      <button type="submit">登录</button>
      <div id="login-status" class="status"></div>
    </form>

    <div id="admin" class="stack" hidden>
      <header>
        <h1>苟姐茶坊后台</h1>
        <button id="logout" class="secondary" type="button">退出</button>
      </header>
      <div class="grid">
        <section>
          <h2>公告编辑</h2>
          <label>首页公告 <textarea id="announcement" maxlength="500"></textarea></label>
          <p><button id="save-announcement" type="button">保存公告</button></p>
        </section>
        <section>
          <h2>业务编辑</h2>
          <label>业务内容 <textarea id="business" maxlength="500"></textarea></label>
          <p><button id="save-business" type="button">保存业务</button></p>
        </section>
      </div>
      <section>
        <h2>联系按钮链接</h2>
        <label>立即联系苟姐跳转地址 <input id="contact-url" maxlength="300" placeholder="https://qm.qq.com/q/zPe75N4XrU" /></label>
        <p><button id="save-contact-url" type="button">保存联系链接</button></p>
      </section>
      <section>
        <h2>留言管理</h2>
        <div id="admin-status" class="status"></div>
        <div id="messages" class="messages"></div>
      </section>
    </div>
  </main>
  <script>
    const login = document.querySelector('#login');
    const admin = document.querySelector('#admin');
    const loginStatus = document.querySelector('#login-status');
    const adminStatus = document.querySelector('#admin-status');
    const messagesRoot = document.querySelector('#messages');
    const announcement = document.querySelector('#announcement');
    const business = document.querySelector('#business');
    const contactUrl = document.querySelector('#contact-url');

    async function api(path, options = {}) {
      const response = await fetch(path, {
        ...options,
        headers: { 'content-type': 'application/json', ...(options.headers || {}) },
      });
      if (!response.ok) throw new Error(await response.text());
      return response.json();
    }

    async function loadAdmin() {
      const data = await api('/api/admin/bootstrap');
      login.hidden = true;
      admin.hidden = false;
      announcement.value = data.announcement;
      business.value = data.businessIntro;
      contactUrl.value = data.contactUrl;
      renderMessages(data.messages);
    }

    login.addEventListener('submit', async (event) => {
      event.preventDefault();
      loginStatus.textContent = '正在登录...';
      try {
        await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: document.querySelector('#password').value }) });
        loginStatus.textContent = '';
        await loadAdmin();
      } catch {
        loginStatus.textContent = '密码不正确。';
      }
    });

    document.querySelector('#logout').addEventListener('click', async () => {
      await api('/api/admin/logout', { method: 'POST' });
      location.reload();
    });

    document.querySelector('#save-announcement').addEventListener('click', async () => {
      await api('/api/admin/announcement', { method: 'PUT', body: JSON.stringify({ value: announcement.value }) });
      adminStatus.textContent = '公告已保存。';
    });

    document.querySelector('#save-business').addEventListener('click', async () => {
      await api('/api/admin/business', { method: 'PUT', body: JSON.stringify({ value: business.value }) });
      adminStatus.textContent = '业务已保存。';
    });

    document.querySelector('#save-contact-url').addEventListener('click', async () => {
      const data = await api('/api/admin/contact-url', { method: 'PUT', body: JSON.stringify({ value: contactUrl.value }) });
      contactUrl.value = data.contactUrl;
      adminStatus.textContent = '联系链接已保存。';
    });

    function statusText(status) {
      if (status === 'hidden') return '隐藏';
      if (status === 'replied') return '已回复';
      return '公开';
    }

    function formatDate(value) {
      const date = parseD1UtcTime(value);
      if (!date) return value;
      const parts = new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(date);
      const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
      return map.year + '-' + map.month + '-' + map.day + ' ' + map.hour + ':' + map.minute + ':' + map.second;
    }

    function parseD1UtcTime(value) {
      if (!value) return null;
      const normalized = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
      const date = new Date(normalized);
      return Number.isNaN(date.getTime()) ? null : date;
    }

    function renderMessages(messages) {
      messagesRoot.textContent = '';
      if (!messages.length) {
        messagesRoot.textContent = '暂无留言。';
        return;
      }
      for (const item of messages) {
        const card = document.createElement('article');
        card.className = 'message';

        const meta = document.createElement('div');
        meta.className = 'message__meta';
        meta.textContent = '#' + item.id + ' · ' + item.name + ' · ' + (item.contact || '未留联系方式') + ' · ' + statusText(item.status) + ' · ' + formatDate(item.createdAt);

        const content = document.createElement('pre');
        content.textContent = item.content;

        const actions = document.createElement('div');
        actions.className = 'message__actions';

        const reply = document.createElement('textarea');
        reply.value = item.reply || '';
        reply.maxLength = 500;

        const saveReply = document.createElement('button');
        saveReply.type = 'button';
        saveReply.textContent = '保存回复';
        saveReply.addEventListener('click', async () => {
          await api('/api/admin/messages/' + item.id + '/reply', { method: 'PATCH', body: JSON.stringify({ reply: reply.value }) });
          adminStatus.textContent = '回复已保存。';
          await loadAdmin();
        });

        const hide = document.createElement('button');
        hide.type = 'button';
        hide.className = 'secondary';
        hide.textContent = item.status === 'hidden' ? '公开展示' : '隐藏';
        hide.addEventListener('click', async () => {
          const status = item.status === 'hidden' ? (item.reply ? 'replied' : 'new') : 'hidden';
          await api('/api/admin/messages/' + item.id + '/status', { method: 'PATCH', body: JSON.stringify({ status }) });
          await loadAdmin();
        });

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'secondary';
        deleteButton.textContent = '删除';
        deleteButton.dataset.confirm = 'false';
        deleteButton.addEventListener('click', async () => {
          if (deleteButton.dataset.confirm !== 'true') {
            deleteButton.dataset.confirm = 'true';
            deleteButton.textContent = '再次确认删除';
            adminStatus.textContent = '再次点击才会永久删除这条留言。';
            return;
          }
          await api('/api/admin/messages/' + item.id, { method: 'DELETE' });
          adminStatus.textContent = '留言已删除。';
          await loadAdmin();
        });

        actions.append(reply, saveReply, hide, deleteButton);
        card.append(meta, content, actions);
        messagesRoot.append(card);
      }
    }

    loadAdmin().catch(() => {});
  </script>
</body>
</html>`
}
