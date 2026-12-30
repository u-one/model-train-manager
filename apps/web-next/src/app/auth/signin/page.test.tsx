import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import SignIn from './page'

const auth = vi.hoisted(() => ({ signIn: vi.fn(), getSession: vi.fn(), push: vi.fn() }))
vi.mock('next-auth/react', () => auth)
vi.mock('next/navigation', () => ({ useRouter: () => auth }))

beforeEach(() => {
  vi.resetAllMocks()
  auth.getSession.mockResolvedValue(null)
})
afterEach(() => vi.unstubAllGlobals())

const email = 'user@example.test'
const password = 'test-password'

function enterCredentials() {
  fireEvent.change(screen.getByPlaceholderText('example@email.com'), { target: { value: email } })
  fireEvent.change(screen.getByPlaceholderText(/パスワード|8文字以上/), { target: { value: password } })
}

it('既存のセッションがあればダッシュボードに移動する', async () => {
  auth.getSession.mockResolvedValue({ user: { email } })
  render(<SignIn />)
  await waitFor(() => expect(auth.push).toHaveBeenCalledWith('/dashboard'))
})

it('資格情報が間違っているときは再試行を許し、成功時に移動する', async () => {
  auth.signIn.mockResolvedValueOnce({ error: 'CredentialsSignin' }).mockResolvedValueOnce({ ok: true })
  render(<SignIn />)
  enterCredentials()
  fireEvent.click(screen.getByRole('button', { name: 'ログイン' }))
  expect(await screen.findByText('メールアドレスまたはパスワードが正しくありません')).toBeVisible()
  expect(auth.push).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'ログイン' }))
  await waitFor(() => expect(auth.push).toHaveBeenCalledWith('/dashboard'))
  expect(auth.signIn).toHaveBeenCalledWith('credentials', { email, password, redirect: false })
})

it('登録後はメールアドレスだけを保持してログインフォームに戻る', async () => {
  const request = vi.fn().mockResolvedValueOnce(Response.json({ error: '重複' }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({}, { status: 201 }))
  vi.stubGlobal('fetch', request)
  render(<SignIn />)
  fireEvent.click(screen.getByText('アカウントをお持ちでない場合はこちら'))
  fireEvent.change(screen.getByPlaceholderText('山田太郎'), { target: { value: '利用者' } })
  enterCredentials()
  fireEvent.click(screen.getByRole('button', { name: 'ユーザー登録' }))
  expect(await screen.findByText('重複')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'ユーザー登録' }))
  expect(await screen.findByText('ユーザー登録が完了しました。ログインしてください。')).toBeVisible()
  expect(request).toHaveBeenCalledWith('/api/auth/register', expect.objectContaining({ method: 'POST' }))
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ email, password, name: '利用者' })
  expect(screen.getByDisplayValue(email)).toBeVisible()
  expect(screen.getByPlaceholderText('パスワード')).toHaveValue('')
  expect(screen.queryByPlaceholderText('山田太郎')).toBeNull()
})

it('Google認証はダッシュボードを戻り先に指定する', async () => {
  render(<SignIn />)
  await act(async () => { fireEvent.click(screen.getByText('Googleアカウントでログイン')) })
  expect(auth.signIn).toHaveBeenCalledWith('google', { callbackUrl: '/dashboard' })
})

it('ユーザー登録の送信中はモードを固定し画面を離れたら中止する', async () => {
  const request = vi.fn().mockReturnValue(new Promise(() => {}))
  vi.stubGlobal('fetch', request)
  const { unmount } = render(<SignIn />)
  fireEvent.click(screen.getByText('アカウントをお持ちでない場合はこちら'))
  fireEvent.change(screen.getByPlaceholderText('山田太郎'), { target: { value: '利用者' } })
  enterCredentials()
  fireEvent.click(screen.getByRole('button', { name: 'ユーザー登録' }))
  expect(screen.getByText('ログインに戻る')).toBeDisabled()
  const signal = request.mock.calls[0][1].signal
  expect(signal.aborted).toBe(false)
  unmount()
  expect(signal.aborted).toBe(true)
})


it('ログインの完了前に画面を離れても移動しない', async () => {
  let finish!: () => void
  auth.signIn.mockReturnValue(new Promise(resolve => { finish = () => resolve({ ok: true }) }))
  const { unmount } = render(<SignIn />)
  enterCredentials()
  fireEvent.click(screen.getByRole('button', { name: 'ログイン' }))
  unmount()
  await act(async () => finish())
  expect(auth.push).not.toHaveBeenCalled()
})
