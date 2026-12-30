import { Prisma } from '@prisma/client'
import { expect, it, vi } from 'vitest'
import { apiErrorResponse } from './api-errors'

vi.mock('@/lib/server/auth', () => ({ getAuthContext: vi.fn() }))

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('internal only', { code, clientVersion: 'test' })
}

it.each([
  ['P2002', 409, 'CONFLICT', '同じ値が既に登録されています'],
  ['P2025', 404, 'NOT_FOUND', '対象が見つかりません'],
  ['P2003', 409, 'CONFLICT', '関連データが残っているため処理できません'],
  ['P2000', 400, 'VALIDATION_ERROR', '入力値が保存可能な長さを超えています']
] as const)('Prisma %s を既存のHTTP応答に変換する', async (key, status, code, error) => {
  const response = apiErrorResponse(prismaError(key), '失敗')
  expect(response.status).toBe(status)
  expect(await response.json()).toEqual({ code, error })
})

it('未対応のPrismaエラーは内部情報を含めず500で返す', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const error = prismaError('P9999')
    const response = apiErrorResponse(error, '更新できませんでした')
    expect(response.status).toBe(500)
    expect(await response.json()).toEqual({ code: 'INTERNAL_ERROR', error: '更新できませんでした' })
    expect(log).toHaveBeenCalledWith('更新できませんでした', error)
  } finally {
    log.mockRestore()
  }
})
