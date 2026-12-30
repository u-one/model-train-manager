import { useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultOwnedVehicleValues, type OwnedVehicleFormData } from '@/lib/validations/owned-vehicle'
import OwnedVehicleFormFields from './OwnedVehicleFormFields'

const products = [
  { id: 1, brand: 'KATO', name: '列車A', productCode: '100', type: 'SINGLE' },
  { id: 2, brand: 'KATO', name: '列車B', productCode: null, type: 'SINGLE' }
]

interface EditorProps {
  vehicleId?: string
  persist?: (urls: string[]) => Promise<void>
  errors?: FieldErrors<OwnedVehicleFormData>
}

function Editor({ vehicleId, persist, errors }: EditorProps) {
  const form = useForm<OwnedVehicleFormData>({ defaultValues: defaultOwnedVehicleValues, errors })
  const [images, setImages] = useState(['/a.png'])
  return <OwnedVehicleFormFields form={form} products={products} imageUrls={images}
    vehicleId={vehicleId} onImageUrlsChange={setImages} onImageUrlsPersist={persist}
    allowProductCodeMatch={!vehicleId} />
}

afterEach(() => vi.unstubAllGlobals())

it('新規登録では重複しないメーカーと品番候補を表示し、独立記録との切替で入力を保持する', () => {
  const { container } = render(<Editor />)
  expect(screen.getByText(/作成後に画像をアップロード/)).toBeVisible()
  expect(container.querySelectorAll('#vehicle-product-brands option')).toHaveLength(1)
  expect(container.querySelectorAll('#vehicle-product-codes option')).toHaveLength(1)
  expect(screen.getByRole('option', { name: 'KATO - 列車A (100)' })).toHaveValue('1')
  fireEvent.change(screen.getByLabelText('品番'), { target: { value: '100' } })
  const type = screen.getByLabelText(/車両タイプ/)
  fireEvent.change(type, { target: { value: 'INDEPENDENT' } })
  expect(screen.queryByLabelText(/製品選択/)).toBeNull()
  fireEvent.change(screen.getByLabelText(/車両名/), { target: { value: '独立車両' } })
  fireEvent.change(type, { target: { value: 'PRODUCT' } })
  expect(screen.getByLabelText('品番')).toHaveValue('100')
  fireEvent.change(type, { target: { value: 'INDEPENDENT' } })
  expect(screen.getByLabelText(/車両名/)).toHaveValue('独立車両')
})

it('画像追加時は重複を除いて保存し、削除後は残ったURLだけを反映する', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ url: '/a.png' }))
    .mockResolvedValueOnce(Response.json({ url: '/b.png' }))
    .mockResolvedValueOnce(Response.json({})))
  vi.stubGlobal('confirm', () => true)
  const persist = vi.fn().mockResolvedValue(undefined)
  const { container } = render(<Editor vehicleId="5" persist={persist} />)
  expect(screen.queryByLabelText('品番')).toBeNull()
  fireEvent.change(container.querySelector('input[type=file]')!, {
    target: { files: [new File(['a'], 'a.png'), new File(['b'], 'b.png')] }
  })
  expect(await screen.findByAltText('画像 2')).toHaveAttribute('src', '/b.png')
  expect(persist).toHaveBeenCalledWith(['/a.png', '/b.png'])
  fireEvent.click(screen.getByLabelText('画像 1 を削除'))
  await waitFor(() => expect(screen.getByAltText('画像 1')).toHaveAttribute('src', '/b.png'))
  expect(persist).toHaveBeenCalledTimes(1)
})

it('画像URLの保存が失敗したらプレビューを更新しない', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ url: '/b.png' })))
  vi.stubGlobal('confirm', () => true)
  const { container } = render(<Editor vehicleId="5" persist={vi.fn().mockRejectedValue(new Error('画像の保存失敗'))} />)
  fireEvent.change(container.querySelector('input[type=file]')!, {
    target: { files: [new File(['b'], 'b.png')] }
  })
  expect(await screen.findByText('画像の保存失敗')).toBeVisible()
  expect(screen.getByAltText('画像 1')).toHaveAttribute('src', '/a.png')
})

it('製品選択と独立記録で入力欄に対応したエラーだけを表示する', () => {
  render(<Editor errors={{
    managementId: { type: 'maxLength', message: '管理IDが長すぎます' },
    vehicleType: { type: 'validate', message: '車両タイプが不正です' },
    currentStatus: { type: 'required', message: '状態を選択してください' },
    storageCondition: { type: 'required', message: '保管状態を選択してください' },
    productId: { type: 'validate', message: '対象製品がありません' },
    independentVehicle: { name: { type: 'required', message: '車両名を入力してください' } }
  }} />)
  expect(screen.getByText('管理IDが長すぎます')).toBeVisible()
  expect(screen.getByText('車両タイプが不正です')).toBeVisible()
  expect(screen.getByText('状態を選択してください')).toBeVisible()
  expect(screen.getByText('保管状態を選択してください')).toBeVisible()
  expect(screen.getByText('対象製品がありません')).toBeVisible()
  expect(screen.queryByText('車両名を入力してください')).toBeNull()
  fireEvent.change(screen.getByLabelText(/車両タイプ/), { target: { value: 'INDEPENDENT' } })
  expect(screen.getByText('車両名を入力してください')).toBeVisible()
  expect(screen.queryByText('対象製品がありません')).toBeNull()
})

it('画像の即時保存がない編集画面でも削除をフォームに反映する', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({})))
  vi.stubGlobal('confirm', () => true)
  render(<Editor vehicleId="5" />)
  fireEvent.click(screen.getByLabelText('画像 1 を削除'))
  await waitFor(() => expect(screen.queryByAltText('画像 1')).toBeNull())
})
