// @vitest-environment node
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { LocalStorage } from './local'

it('画像の保存先を正規化し、URLからメタデータの取得と削除ができる', async () => {
  const root = await mkdtemp(join(tmpdir(), 'vehicle-images-'))
  const cwd = vi.spyOn(process, 'cwd').mockReturnValue(root)
  try {
    const storage = new LocalStorage()
    cwd.mockRestore()
    const image = await storage.upload(new File(['png'], 'a.png'), {
      pathname: 'products\\1//a b.png'
    })
    expect(image).toMatchObject({ key: 'products/1/a b.png', url: '/uploads/products/1/a%20b.png', size: 3 })
    const copy = await storage.upload(Buffer.from('copy'), { pathname: image.key, addRandomSuffix: true })
    expect(copy.key).toMatch(/^products\/1\/\d+-[a-z0-9]+-a b\.png$/)
    expect(await storage.getMetadata('https://example.test' + image.url)).toMatchObject({
      key: image.key, size: 3, contentType: 'image/png'
    })
    await storage.delete(image.url)
    expect(await storage.list('products/1/')).toMatchObject([{ key: copy.key, size: 4 }])
    expect(await storage.list('products/2/')).toEqual([])
  } finally {
    cwd.mockRestore()
    await rm(root, { recursive: true, force: true })
  }
})

it.each(['', '/', 'products/./a.png', 'products\\..\\a.png'])('不正な保存パス %s を拒否する', async pathname => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    await expect(new LocalStorage().upload(Buffer.from('png'), { pathname })).rejects.toThrow('Invalid upload path')
  } finally {
    error.mockRestore()
  }
})
