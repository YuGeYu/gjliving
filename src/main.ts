import './style.css'
import { goujieTeaBrand } from './brand/goujieTea'
import { fetchOwnMessage, fetchPublicBootstrap, fetchPublicMessages, submitMessage } from './api/client'
import { createLivingRoomScene } from './scene/createScene'
import { createWalkControls } from './controls/walkControls'
import { createMobileJoystick } from './controls/mobileJoystick'

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <main class="room-app" aria-label="苟姐茶坊 3D 官网首页">
    <canvas id="room-canvas"></canvas>
    <div class="hud">
      <div class="status">
        <strong>${goujieTeaBrand.name}</strong>
        <span class="welcome">${goujieTeaBrand.welcome}</span>
        <span class="tagline">${goujieTeaBrand.tagline}</span>
        <span class="control-hint">WASD / 方向键移动，拖动屏幕转视角</span>
        <div class="hud-actions">
          <button id="enter-tea-house" type="button">${goujieTeaBrand.actions.enter}</button>
          <button id="view-tea-menu" type="button">${goujieTeaBrand.actions.menu}</button>
        </div>
      </div>
      <button id="reset-view" type="button">重置视角</button>
    </div>
    <div id="joystick" class="joystick" aria-hidden="true">
      <div class="joystick__knob"></div>
    </div>
    <a
      id="contact-goujie"
      class="contact-goujie"
      href="https://qm.qq.com/q/zPe75N4XrU"
      target="_blank"
      rel="noopener noreferrer"
    >
      立即联系苟姐
    </a>
    <section id="message-panel" class="message-panel" aria-live="polite" aria-label="留言簿" hidden>
      <div class="message-panel__header">
        <div>
          <strong>留言簿</strong>
          <span>留下联系方式，店里会尽快回复。</span>
        </div>
        <button id="close-message-panel" type="button" aria-label="关闭留言簿">×</button>
      </div>
      <form id="message-form" class="message-form">
        <label>
          姓名
          <input id="message-name" name="name" maxlength="40" autocomplete="name" placeholder="怎么称呼" required />
        </label>
        <label>
          联系方式
          <input id="message-contact" name="contact" maxlength="80" autocomplete="tel" placeholder="电话或微信" />
        </label>
        <label>
          留言
          <textarea id="message-content" name="content" maxlength="500" rows="4" placeholder="想咨询的内容" required></textarea>
        </label>
        <button type="submit">提交留言</button>
      </form>
      <button id="view-public-messages" class="message-panel__secondary-action" type="button">看看大家的留言</button>
      <div id="message-result" class="message-result" hidden></div>
    </section>
    <section id="public-messages-panel" class="public-messages-panel" aria-live="polite" aria-label="大家的留言" hidden>
      <div class="public-messages-panel__header">
        <div>
          <strong>大家的留言</strong>
          <span>这里只显示管理员公开展示的留言。</span>
        </div>
        <button id="close-public-messages-panel" type="button" aria-label="关闭大家的留言">×</button>
      </div>
      <div id="public-messages-list" class="public-messages-list">正在加载...</div>
    </section>
  </main>
`

const canvas = document.querySelector<HTMLCanvasElement>('#room-canvas')!
const resetButton = document.querySelector<HTMLButtonElement>('#reset-view')!
const enterButton = document.querySelector<HTMLButtonElement>('#enter-tea-house')!
const menuButton = document.querySelector<HTMLButtonElement>('#view-tea-menu')!
const joystickElement = document.querySelector<HTMLDivElement>('#joystick')!
const statusPanel = document.querySelector<HTMLDivElement>('.status')!
const messagePanel = document.querySelector<HTMLElement>('#message-panel')!
const messageForm = document.querySelector<HTMLFormElement>('#message-form')!
const messageResult = document.querySelector<HTMLDivElement>('#message-result')!
const closeMessagePanel = document.querySelector<HTMLButtonElement>('#close-message-panel')!
const contactButton = document.querySelector<HTMLAnchorElement>('#contact-goujie')!
const viewPublicMessagesButton = document.querySelector<HTMLButtonElement>('#view-public-messages')!
const publicMessagesPanel = document.querySelector<HTMLElement>('#public-messages-panel')!
const closePublicMessagesPanel = document.querySelector<HTMLButtonElement>('#close-public-messages-panel')!
const publicMessagesList = document.querySelector<HTMLDivElement>('#public-messages-list')!

const room = createLivingRoomScene(canvas)
const joystick = createMobileJoystick(joystickElement)
const controls = createWalkControls({
  camera: room.camera,
  domElement: canvas,
  joystick,
  resetButton,
})

enterButton.addEventListener('click', () => {
  statusPanel.classList.add('is-minimized')
})

menuButton.addEventListener('click', () => {
  openMessagePanel()
})

fetchPublicBootstrap().then((content) => {
  room.contentBoards.updateAnnouncement(content.announcement)
  room.contentBoards.updateBusiness(content.businessIntro)
  contactButton.href = content.contactUrl || 'https://qm.qq.com/q/zPe75N4XrU'
})

const storedPublicId = localStorage.getItem('goujie-message-public-id')
if (storedPublicId) {
  void refreshOwnMessage(storedPublicId)
}

closeMessagePanel.addEventListener('click', () => {
  messagePanel.hidden = true
})

viewPublicMessagesButton.addEventListener('click', () => {
  void openPublicMessagesPanel()
})

closePublicMessagesPanel.addEventListener('click', () => {
  publicMessagesPanel.hidden = true
})

messageForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  const formData = new FormData(messageForm)
  setMessageResult('正在提交留言...', false)

  try {
    const message = await submitMessage({
      name: String(formData.get('name') ?? ''),
      contact: String(formData.get('contact') ?? ''),
      content: String(formData.get('content') ?? ''),
    })
    localStorage.setItem('goujie-message-public-id', message.publicId)
    messageForm.reset()
    renderMessage(message)
  } catch (error) {
    setMessageResult(error instanceof Error ? error.message : '提交失败，请稍后再试。', false)
  }
})

let lastTime = performance.now()
let wasNearMessageBook = false

function tick(now: number) {
  const deltaSeconds = Math.min((now - lastTime) / 1000, 0.05)
  lastTime = now

  controls.update(deltaSeconds)
  updateMessageZone()
  room.renderer.render(room.scene, room.camera)
  requestAnimationFrame(tick)
}

requestAnimationFrame(tick)

function updateMessageZone() {
  const dx = room.camera.position.x - -3.1
  const dz = room.camera.position.z - 0.35
  const isNear = Math.hypot(dx, dz) < 1.2

  if (isNear && !wasNearMessageBook) {
    openMessagePanel()
  }

  wasNearMessageBook = isNear
}

function openMessagePanel() {
  messagePanel.hidden = false
  const publicId = localStorage.getItem('goujie-message-public-id')
  if (publicId) {
    void refreshOwnMessage(publicId)
  }
}

async function refreshOwnMessage(publicId: string) {
  try {
    renderMessage(await fetchOwnMessage(publicId))
  } catch {
    localStorage.removeItem('goujie-message-public-id')
  }
}

function renderMessage(message: {
  name: string
  contact: string
  content: string
  reply: string
  status: string
  createdAt: string
}) {
  const replyText = message.reply ? `管理员回复：${message.reply}` : '管理员还没有回复。'
  setMessageResult(
    `已收到 ${message.name || '你的'} 的留言。\n留言：${message.content}\n${replyText}`,
    Boolean(message.reply),
  )
}

function setMessageResult(text: string, isReplied: boolean) {
  messageResult.hidden = false
  messageResult.classList.toggle('is-replied', isReplied)
  messageResult.textContent = text
}

async function openPublicMessagesPanel() {
  publicMessagesPanel.hidden = false
  publicMessagesList.textContent = '正在加载...'

  try {
    const messages = await fetchPublicMessages()
    renderPublicMessages(messages)
  } catch {
    publicMessagesList.textContent = '留言加载失败，请稍后再试。'
  }
}

function renderPublicMessages(
  messages: Array<{
    name: string
    content: string
    reply: string
    createdAt: string
    repliedAt: string | null
  }>,
) {
  publicMessagesList.textContent = ''

  if (!messages.length) {
    publicMessagesList.textContent = '暂时还没有公开留言'
    return
  }

  for (const message of messages) {
    const card = document.createElement('article')
    card.className = 'public-message-card'

    const meta = document.createElement('div')
    meta.className = 'public-message-card__meta'
    meta.textContent = `${message.name || '茶坊朋友'} · ${formatDate(message.createdAt)}`

    const content = document.createElement('p')
    content.textContent = message.content

    const reply = document.createElement('p')
    reply.className = 'public-message-card__reply'
    reply.textContent = message.reply ? `管理员回复：${message.reply}` : '管理员还没有回复。'

    card.append(meta, content, reply)
    publicMessagesList.append(card)
  }
}

function formatDate(value: string) {
  const date = parseD1UtcTime(value)
  if (!date) return value

  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date)
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`
}

function parseD1UtcTime(value: string) {
  if (!value) return null
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}
