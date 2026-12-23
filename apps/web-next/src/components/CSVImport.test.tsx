import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import CSVImport from './CSVImport'

afterEach(() => vi.unstubAllGlobals())

it('取込欄ごとにファイルを管理し、解析失敗時に行ごとのエラーを表示できる', async () => {
  const request = vi.fn().mockResolvedValue(Response.json({
    error: '解析失敗', details: { errors: ['行 3: ブランドが空です'], skippedRows: [3] }
  }, { status: 400 }))
  vi.stubGlobal('fetch', request)
  render(<>
    <CSVImport title="製品" endpoint="/products" />
    <CSVImport title="保有車両" endpoint="/owned" enableChunkedUpload />
  </>)
  const [products, vehicles] = screen.getAllByLabelText('CSVファイルを選択')
  expect(products.id).not.toBe(vehicles.id)
  const file = new File([''], 'products.CSV')
  Object.defineProperty(file, 'text', { value: async () => '1,2,3,4,5\nブランド,品番,親品番,種別,商品名\n,1,,単品,電車' })
  fireEvent.change(products, { target: { files: [file] } })
  const [submit, other] = screen.getAllByText('インポート実行')
  await waitFor(() => expect(submit).toBeEnabled())
  expect(other).toBeDisabled()
  fireEvent.click(submit)
  await screen.findByText('解析失敗')
  fireEvent.click(screen.getByText('CSVプレビューを表示'))
  expect(screen.getByText('ブランドが空です')).toBeInTheDocument()
})
