import { decodeStorageKey } from '@/shared/storage/key'
import { isAbsolute, relative, resolve, sep } from 'path'
import type { UploadOptions } from './interface'

export function getRelativeKey(key: string, baseUrl: string): string {
  // URL パーサーによる暗黙のパス短縮を避け、保存時と同じ階層で照合する。
  const path = key.replace(/^https?:\/\/[^/\\?#]+\//i, '/')
  const prefix = baseUrl + '/'
  if (path !== key && !path.startsWith(prefix)) throw new Error('Invalid local storage URL')
  const raw = path.startsWith(prefix) ? path.slice(prefix.length) : path
  const relativeKey = decodeStorageKey(raw)
  if (!relativeKey) throw new Error('Invalid storage path')
  return relativeKey
}

export function resolveFilePath(relativeKey: string, baseDir: string): string {
  const filePath = resolve(baseDir, relativeKey)
  const pathFromBase = relative(baseDir, filePath)
  if (!pathFromBase || isAbsolute(pathFromBase) || pathFromBase === '..' || pathFromBase.startsWith(`..${sep}`)) {
    throw new Error('Invalid storage path')
  }
  return filePath
}

export function uploadKey(options: UploadOptions) {
  // ファイル名にタイムスタンプを追加してユニークにする
  const timestamp = Date.now()
  const randomSuffix = Math.random().toString(36).substring(2, 8)
  const pathParts = options.pathname.split(/[\\/]+/).filter(Boolean)
  if (pathParts.length === 0 || pathParts.some(part => part === '.' || part === '..')) {
    throw new Error('Invalid upload path')
  }
  const leaf = pathParts.pop() as string
  const filename = options.addRandomSuffix
    ? `${timestamp}-${randomSuffix}-${leaf}`
    : leaf
  return [...pathParts, filename].join('/')
}
