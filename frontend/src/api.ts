const API_BASE = '/api'

interface ApiResponse {
  [key: string]: unknown
}

interface AuthResponse extends ApiResponse {
  username: string
}

interface ThreadsResponse extends ApiResponse {
  threads: Thread[]
}

interface ThreadResponse extends ApiResponse {
  thread: Thread
}

interface SearchResponse extends ApiResponse {
  results: Thread[]
}

interface OkResponse extends ApiResponse {
  ok: boolean
}

export interface Post {
  id?: number
  username: string
  description: string | null
  whiteboard_data: string | null
  thread_id: number
}

export interface Thread {
  id: number
  title: string
  user_id: number
  posts?: Post[]
  gemini_response?: string | null
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data as T
}

export function signup(username: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export function signin(username: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/signin', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export function googleSignIn(credential: string): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential }),
  })
}

export function signout(): Promise<OkResponse> {
  return request<OkResponse>('/auth/signout', { method: 'POST' })
}

export function getMe(): Promise<AuthResponse> {
  return request<AuthResponse>('/me')
}

export function getThreads(): Promise<ThreadsResponse> {
  return request<ThreadsResponse>('/threads')
}

export function getThread(id: number): Promise<ThreadResponse> {
  return request<ThreadResponse>(`/threads/${id}`)
}

export function createThread(data: { title: string; description?: string; whiteboard_data?: string }): Promise<ThreadResponse> {
  return request<ThreadResponse>('/threads', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function replyToThread(threadId: number, data: { description?: string; whiteboard_data?: string }): Promise<OkResponse> {
  return request<OkResponse>(`/threads/${threadId}/reply`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function searchThreads(query: string): Promise<SearchResponse> {
  return request<SearchResponse>('/search', {
    method: 'POST',
    body: JSON.stringify({ query }),
  })
}
