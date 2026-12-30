import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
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


function selectCSV(name: string, text: () => Promise<string>) {
  const file = new File([], name)
  Object.defineProperty(file, 'text', { value: text })
  fireEvent.change(screen.getByLabelText('CSVファイルを選択'), { target: { files: [file] } })
}

it('拡張子・読み込みの失敗時には送信せず、選択解除でエラーを消す', async () => {
  render(<CSVImport title="製品" endpoint="/products" />)
  selectCSV('a.txt', async () => '')
  expect(screen.getByText('CSVファイルを選択してください')).toBeVisible()
  selectCSV('b.csv', async () => { throw new Error('read failed') })
  expect(await screen.findByText('ファイルの読み込みに失敗しました')).toBeVisible()
  fireEvent.change(screen.getByLabelText('CSVファイルを選択'), { target: { files: [] } })
  expect(screen.queryByText('エラー')).toBeNull()
  expect(screen.getByText('インポート実行')).toBeDisabled()
})

it.each(['success', 'failure'])('選び直した後に古いファイルの読込結果を破棄する %s', async status => {
  render(<CSVImport title="製品" endpoint="/products" />)
  let finish!: () => void
  selectCSV('old.csv', () => new Promise<string>((resolve, reject) => {
    finish = () => status === 'success' ? resolve('old') : reject(new Error('old'))
  }))
  selectCSV('new.csv', async () => 'new')
  await screen.findByText(/new.csv/)
  await act(async () => finish())
  expect(screen.queryByText('エラー')).toBeNull()
  expect(screen.getByText(/new.csv/)).toBeVisible()
})

it('分割取込中は操作を無効にし、成功件数を通知し、リセットで結果を消す', async () => {
  let finish!: (response: Response) => void
  const request = vi.fn().mockReturnValueOnce(new Promise<Response>(resolve => { finish = resolve }))
    .mockResolvedValueOnce(Response.json({ error: '失敗' }, { status: 400 }))
  vi.stubGlobal('fetch', request)
  const onSuccess = vi.fn()
  render(<CSVImport title="保有" endpoint="/owned" enableChunkedUpload chunkSize={1} onSuccess={onSuccess} />)
  selectCSV('test.csv', async () => 'header\nrow1\nrow2')
  await screen.findByText(/test.csv/)
  fireEvent.click(screen.getByText('インポート実行'))
  expect(await screen.findByText('50%')).toBeVisible()
  expect(screen.getByText('リセット')).toBeDisabled()
  await act(async () => finish(Response.json({ results: {
    successCount: 1, totalRows: 1, errorCount: 0, errors: [], independentCount: 1
  } })))
  expect(screen.getByText(/独立車両: 1件/)).toBeVisible()
  expect(screen.getByText('[チャンク2] 失敗')).toBeInTheDocument()
  expect(onSuccess).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByText('リセット'))
  expect(screen.queryByText(/test.csv/)).toBeNull()
  expect(screen.queryByText('インポート結果（エラーあり）')).toBeNull()
  expect(screen.getByText('インポート実行')).toBeDisabled()
})

it('通信失敗時と成功件数ゼロでは成功通知せず再実行を許可する', async () => {
  const request = vi.fn().mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(Response.json({ results: { successCount: 0, totalRows: 0, errorCount: 0, errors: [] } }))
  vi.stubGlobal('fetch', request)
  const onSuccess = vi.fn()
  render(<CSVImport title="製品" endpoint="/products" onSuccess={onSuccess} />)
  selectCSV('test.csv', async () => 'header')
  await screen.findByText(/test.csv/)
  fireEvent.click(screen.getByText('インポート実行'))
  expect(await screen.findByText(/通信に失敗/)).toBeVisible()
  fireEvent.click(screen.getByText('インポート実行'))
  expect(await screen.findByText('インポート完了')).toBeVisible()
  expect(onSuccess).not.toHaveBeenCalled()
})
