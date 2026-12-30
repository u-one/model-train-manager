// @vitest-environment node
import { expect, it } from 'vitest'
import { join } from 'node:path'
import { getRelativeKey, resolveFilePath } from './local-path'

it.each(['products/2/a b.png', '/uploads/products/2/a%20b.png', 'https://example.test/uploads/products/2/a%20b.png'])(
  '保存キーとURLが同じファイルを指す %s', value => {
    const key = getRelativeKey(value, '/uploads')
    expect(key).toBe('products/2/a b.png')
    const root = join(process.cwd(), 'uploads')
    expect(resolveFilePath(key, root)).toBe(join(root, 'products', '2', 'a b.png'))
  }
)

it.each([
  '', '/uploads/', '/uploads/products//a.png', '/uploads/products/./a.png',
  '/uploads/products/../a.png', 'products/a%2Fb.png', 'products/a%5Cb.png',
  'products/a%252Fb.png', 'a%00b.png', 'invalid%', 'https://example.test/other/a.png'
])('保存時と階層や解釈が変わるキーを拒否する %s', value => {
  expect(() => getRelativeKey(value, '/uploads')).toThrow()
})

it.each(['', '..', '../other/image.png'])('保存先の外とルート自体を拒否する %s', key => {
  expect(() => resolveFilePath(key, process.cwd())).toThrow('Invalid storage path')
})
