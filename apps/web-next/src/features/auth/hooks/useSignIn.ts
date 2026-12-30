import { getSession, signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import type { Registration } from '../contracts'

type Action = 'login' | 'register' | 'google'

async function register(form: Registration, signal: AbortSignal): Promise<string | undefined> {
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    })
    const data = await response.json()
    if (!response.ok) return data.error || 'ユーザー登録に失敗しました'
  } catch {
    return 'ユーザー登録中にエラーが発生しました'
  }
}

async function signInWithCredentials({ email, password }: Registration) {
  try {
    const result = await signIn('credentials', { email, password, redirect: false })
    if (result?.error) return { error: 'メールアドレスまたはパスワードが正しくありません' }
    return { ok: result?.ok }
  } catch {
    return { error: 'ログイン中にエラーが発生しました' }
  }
}

export function useSignIn() {
  const router = useRouter()
  const [pending, setPending] = useState<Action | null>(null)
  const active = useRef<AbortController | null>(null)
  const [login, setLogin] = useState(true)
  const [formData, setFormData] = useState<Registration>({ email: '', password: '', name: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let current = true
    getSession().then(session => {
      if (session && current) router.push('/dashboard')
    })
    return () => { current = false }
  }, [router])
  useEffect(() => () => active.current?.abort(), [])

  const submitRegistration = async (signal: AbortSignal) => {
    setSuccess('')
    const message = await register(formData, signal)
    if (signal.aborted) return
    if (message) return setError(message)
    setSuccess('ユーザー登録が完了しました。ログインしてください。')
    setLogin(true)
    setFormData({ email: formData.email, password: '', name: '' })
  }

  const submit = async (action: Action) => {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    const { signal } = controller
    setPending(action)
    try {
      if (action === 'google') {
        await signIn('google', { callbackUrl: '/dashboard' })
        return
      }
      setError('')
      if (action === 'register') {
        await submitRegistration(signal)
        return
      }
      const result = await signInWithCredentials(formData)
      if (signal.aborted) return
      if (result.error) setError(result.error)
      else if (result.ok) router.push('/dashboard')
    } catch (error) {
      if (!signal.aborted) console.error('Sign in error:', error)
    } finally {
      active.current = null
      if (!signal.aborted) setPending(null)
    }
  }

  return {
    login, formData, error, success, busy: !!pending,
    isLoading: pending === 'google' || pending === 'login',
    handleGoogleSignIn: () => submit('google'),
    handleSubmit: (event: FormEvent) => {
      event.preventDefault()
      return submit(login ? 'login' : 'register')
    },
    handleInputChange: ({ target: { name, value } }: ChangeEvent<HTMLInputElement>) => {
      setFormData(previous => ({ ...previous, [name]: value }))
    },
    toggleMode: () => {
      setLogin(previous => !previous)
      setError('')
      setSuccess('')
    }
  }
}
