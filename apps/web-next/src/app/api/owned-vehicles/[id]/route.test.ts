import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { ApiError } from '@/lib/server/api-errors'
import { DELETE, GET, PATCH, PUT } from './route'

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), access: vi.fn(), save: vi.fn(), link: vi.fn(),
  detail: vi.fn(), remove: vi.fn(), update: vi.fn()
}))
vi.mock('@/features/owned-vehicles/server', () => ({
  getVehicleDetail: mocks.detail, deleteVehicle: mocks.remove
}))
vi.mock('@/lib/prisma', () => ({ prisma: {} }))
vi.mock('@/lib/server/auth', () => ({ getAuthContext: mocks.auth }))
vi.mock('@/lib/server/products', () => ({ linkProductToOwnedVehicle: mocks.link }))
vi.mock('@/lib/server/owned-vehicles', () => ({ updateOwnedVehicle: mocks.update, updateOwnedVehicleImageUrls: mocks.save }))
vi.mock('@/lib/server/image-auth', () => ({
  authorizeImageEntity: mocks.access,
  imageUrlBelongsToEntity: (url: string) => url.startsWith('/uploads/owned-vehicles/1/')
}))

function patch(body: unknown) {
  return PATCH(new NextRequest('http://localhost/api/owned-vehicles/1', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }), { params: Promise.resolve({ id: '1' }) })
}

describe('保有車両の画像更新', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.auth.mockResolvedValue({ session: { user: { email: 'owner@example.com' } }, user: { id: 2 } })
    mocks.access.mockResolvedValue({ ok: true, entityType: 'owned-vehicle', entityId: 1, imageUrls: [] })
    mocks.save.mockResolvedValue({ imageUrls: [] })
  })

  it('画像を全削除した空配列を保存する', async () => {
    expect((await patch({ imageUrls: [] })).status).toBe(200)
    expect(mocks.save).toHaveBeenCalledWith(1, [], 2)
  })

  it('未認証の更新を拒否する', async () => {
    mocks.auth.mockResolvedValue({ session: null, user: null })
    expect((await patch({ imageUrls: [] })).status).toBe(401)
    expect(mocks.save).not.toHaveBeenCalled()
  })

  it('他人の車両の更新を拒否する', async () => {
    mocks.access.mockResolvedValue({ ok: false, status: 403, code: 'FORBIDDEN', error: '権限がありません' })
    expect((await patch({ imageUrls: [] })).status).toBe(403)
    expect(mocks.save).not.toHaveBeenCalled()
  })

  it('別車両の画像URLを拒否する', async () => {
    expect((await patch({ imageUrls: ['/uploads/owned-vehicles/9/image.png'] })).status).toBe(400)
    expect(mocks.save).not.toHaveBeenCalled()
  })

  it('保存の非同期エラーをJSON応答に変換する', async () => {
    mocks.save.mockRejectedValue(new Error('DB unavailable'))
    const response = await patch({ imageUrls: [] })
    expect(response.status).toBe(500)
    expect(await response.json()).toMatchObject({ error: '保有車両を更新できませんでした' })
  })

  it('既存の製品紐付けを維持する', async () => {
    mocks.link.mockResolvedValue({ id: 1 })
    expect((await patch({ productId: 3 })).status).toBe(200)
    expect(mocks.link).toHaveBeenCalledWith(3, 1, 2)
  })
})

describe('保有車両の詳細・編集・削除', () => {
  const endpoint = 'http://localhost/api/owned-vehicles/4'
  const params = Promise.resolve({ id: '4' })
  const session = { user: { email: 'owner@example.com' } }

  beforeEach(() => {
    vi.resetAllMocks()
    mocks.auth.mockResolvedValue({ session, user: { id: 7 } })
  })

  it('利用者レコードがなければ詳細を取得しない', async () => {
    mocks.auth.mockResolvedValue({ session, user: null })
    const response = await GET(new NextRequest(endpoint), { params })
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ code: 'NOT_FOUND', error: 'ユーザーが見つかりません' })
    expect(mocks.detail).not.toHaveBeenCalled()
  })

  it.each(['0', '4.5', '9007199254740992'])('不正な車両ID %s では削除しない', async id => {
    const response = await DELETE(new NextRequest(endpoint, { method: 'DELETE' }), { params: Promise.resolve({ id }) })
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'VALIDATION_ERROR' })
    expect(mocks.remove).not.toHaveBeenCalled()
  })

  it('本人の詳細と構成車両をJSONで返す', async () => {
    const vehicle = { id: 4, userId: 7, componentOwnedVehicles: [{ id: 5 }] }
    mocks.detail.mockResolvedValue(vehicle)
    const response = await GET(new NextRequest(endpoint), { params })
    expect(mocks.detail).toHaveBeenCalledWith(4, 7)
    expect(await response.json()).toEqual(vehicle)
  })

  it('不正な更新内容は保存せず、製品紐付けと画像の同時指定も拒否する', async () => {
    const invalid = await PUT(new NextRequest(endpoint, { method: 'PUT', body: '{}' }), { params })
    expect(invalid.status).toBe(400)
    expect(mocks.update).not.toHaveBeenCalled()
    expect((await patch({ productId: 1, imageUrls: [] })).status).toBe(400)
    expect(mocks.link).not.toHaveBeenCalled()
    expect(mocks.save).not.toHaveBeenCalled()
  })

  it('PUTでは本人IDと正規化後の入力を渡し、更新結果を返す', async () => {
    const data = { vehicleType: 'PRODUCT', productId: 2, currentStatus: 'NORMAL', storageCondition: 'WITH_CASE' }
    mocks.update.mockResolvedValue({ id: 4, managementId: 'M1' })
    const response = await PUT(new NextRequest(endpoint, {
      method: 'PUT', body: JSON.stringify({ ...data, managementId: ' M1 ' })
    }), { params })
    expect(mocks.update).toHaveBeenCalledWith(4, { ...data, managementId: 'M1' }, 7)
    expect(await response.json()).toEqual({ id: 4, managementId: 'M1' })
  })

  it('不正なJSONは共通エラーに変換する', async () => {
    const response = await PUT(new NextRequest(endpoint, { method: 'PUT', body: '{' }), { params })
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'VALIDATION_ERROR' })
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it('本人の削除完了を待って成功を返し、再削除時は404を維持する', async () => {
    const remove = () => DELETE(new NextRequest(endpoint, { method: 'DELETE' }), { params })
    expect(await (await remove()).json()).toEqual({ message: 'Owned vehicle deleted successfully' })
    expect(mocks.remove).toHaveBeenCalledWith(4, 7)
    mocks.remove.mockRejectedValue(new ApiError('保有車両が見つかりません', 404, 'NOT_FOUND'))
    expect((await remove()).status).toBe(404)
  })
})
