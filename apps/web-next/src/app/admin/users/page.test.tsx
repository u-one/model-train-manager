import { render, screen, fireEvent } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import AdminUsers from './page'
import AdminDashboard from '../page'

afterEach(() => vi.unstubAllGlobals())

it('管理者はユーザー一覧を取得しメールアドレスで絞り込める', async () => {
  const users = ['abc', 'lmn'].map((name, id) => ({
    id, name, email: name + '@example.test', createdAt: '2026-01-01', updatedAt: '2026-01-01',
    _count: { ownedVehicles: 1 }
  }))
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ users })))
  render(<AdminUsers />)
  expect(await screen.findByText('abc')).toBeVisible()
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'LMN@' } })
  expect(screen.queryByText('abc')).toBeNull()
  expect(screen.getByText('lmn')).toBeVisible()
})

it('ダッシュボードに取得した統計を表示する', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ totalProducts: 42 })))
  render(<AdminDashboard />)
  expect(await screen.findByText('42')).toBeVisible()
})


it('画面を離れたら管理者向けの読み込みを中止する', () => {
  const request = vi.fn().mockReturnValue(new Promise(() => {}))
  vi.stubGlobal('fetch', request)
  const { unmount } = render(<AdminUsers />)
  const signal = request.mock.calls[0][1].signal
  expect(signal.aborted).toBe(false)
  unmount()
  expect(signal.aborted).toBe(true)
})
