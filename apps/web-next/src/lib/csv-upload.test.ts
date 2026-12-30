// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest'
import { uploadCSV, uploadVehicleChunks } from './csv-upload'

afterEach(() => vi.unstubAllGlobals())

function rejected() {
  return Response.json({
    error: 'CSVファイルの解析でエラーが発生しました',
    details: { errors: ['行 2: 日付が不正です'], skippedRows: [2] }
  }, { status: 400 })
}

it('通常取込は解析エラーとプレビュー用の行番号を返す', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(rejected()))
  const result = await uploadCSV('/import', new File(['csv'], 'product.csv'))
  expect(result).toMatchObject({ details: { errors: ['行 2: 日付が不正です'], skippedRows: [2] } })
})

it('解析エラー後も取込を続け、端数の失敗分を実際の行数で集計する', async () => {
  const request = vi.fn()
    .mockResolvedValueOnce(rejected())
    .mockResolvedValueOnce(Response.json({ results: {
      totalRows: 2, successCount: 2, errorCount: 0, linkedCount: 1, independentCount: 1, errors: []
    } }))
    .mockResolvedValueOnce(rejected())
  vi.stubGlobal('fetch', request)
  const progress = vi.fn()
  const result = await uploadVehicleChunks('/import', 'ID\nA\nB\nC\nD\nE\n', 2, progress)
  expect(request).toHaveBeenCalledTimes(3)
  expect(await request.mock.calls[1][1].body.get('file').text()).toBe('ID\nC\nD')
  expect(result).toEqual({ results: {
    totalRows: 5, successCount: 2, linkedCount: 1, independentCount: 1, errorCount: 3,
    errors: ['[チャンク1] 行 2: 日付が不正です', '[チャンク3] 行 2: 日付が不正です']
  } })
  expect(progress).toHaveBeenLastCalledWith({ current: 3, total: 3, percentage: 100 })
})

it('ヘッダーのみなら送信しない', async () => {
  const request = vi.fn()
  vi.stubGlobal('fetch', request)
  expect(await uploadVehicleChunks('/import', 'header\n', 10, vi.fn())).toHaveProperty('error')
  expect(request).not.toHaveBeenCalled()
})

it.each([49, 50, 51])('%i行でHTTP失敗した最後のチャンクの件数を保つ', async size => {
  const request = vi.fn()
  if (size > 50) request.mockResolvedValueOnce(Response.json({ results: {
    totalRows: 50, successCount: 50, errorCount: 0, errors: []
  } }))
  request.mockResolvedValueOnce(Response.json({ error: '失敗' }, { status: 500 }))
  vi.stubGlobal('fetch', request)
  const csv = 'ID\n' + Array.from({ length: size }, (_, i) => i).join('\n')
  const response = await uploadVehicleChunks('/import', csv, 50, vi.fn())
  expect(response).toMatchObject({ results: { totalRows: size, errorCount: size === 51 ? 1 : size } })
  expect(request).toHaveBeenCalledTimes(Math.ceil(size / 50))
})

it('切断時は未送信のチャンクへ進まない', async () => {
  const request = vi.fn().mockRejectedValue(new Error('切断'))
  vi.stubGlobal('fetch', request)
  await expect(uploadVehicleChunks('/import', 'ID\n1\n2', 1, vi.fn())).rejects.toThrow('切断')
  expect(request).toHaveBeenCalledOnce()
})
