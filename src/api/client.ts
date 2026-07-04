export type PublicBootstrap = {
  announcement: string
  businessIntro: string
  contactUrl: string
}

export type MessageRecord = {
  id?: number
  publicId: string
  name: string
  contact: string
  content: string
  reply: string
  status: string
  createdAt: string
  repliedAt: string | null
}

export type PublicMessageRecord = {
  name: string
  content: string
  reply: string
  status: string
  createdAt: string
  repliedAt: string | null
}

const DEFAULT_BOOTSTRAP: PublicBootstrap = {
  announcement: '微信号：gxl275938408\n手机号：15775801816',
  businessIntro: '麻将娱乐\n扑克牌娱乐\n天王洗衣',
  contactUrl: 'https://qm.qq.com/q/zPe75N4XrU',
}

async function requestJson<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...init?.headers,
    },
  })

  if (!response.ok) {
    const message = await response.text().catch(() => '')
    throw new Error(message || `Request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

export async function fetchPublicBootstrap(): Promise<PublicBootstrap> {
  try {
    return await requestJson<PublicBootstrap>('/api/public/bootstrap')
  } catch (error) {
    console.warn('Using default site content because bootstrap failed.', error)
    return DEFAULT_BOOTSTRAP
  }
}

export async function submitMessage(payload: {
  name: string
  contact: string
  content: string
}): Promise<MessageRecord> {
  return requestJson<MessageRecord>('/api/messages', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function fetchOwnMessage(publicId: string): Promise<MessageRecord> {
  return requestJson<MessageRecord>(`/api/messages/${encodeURIComponent(publicId)}`)
}

export async function fetchPublicMessages(): Promise<PublicMessageRecord[]> {
  const result = await requestJson<{ messages: PublicMessageRecord[] }>('/api/public/messages')
  return result.messages
}
