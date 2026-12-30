import { relative, resolve, sep } from 'path'
import type { UploadOptions } from './interface'

export function getRelativeKey(key: string, baseUrl: string): string {
  let pathValue = key
  if (/^https?:\/\//i.test(key)) {
    const url = new URL(key)
    if (!url.pathname.startsWith(`${baseUrl}/`)) {
      throw new Error('Invalid local storage URL')
    }
    pathValue = url.pathname
  }
  if (pathValue.startsWith(`${baseUrl}/`)) {
    pathValue = pathValue.slice(baseUrl.length + 1)
  }
  return decodeURIComponent(pathValue).replace(/^[/\\]+/, '')
}

export function resolveFilePath(relativeKey: string, baseDir: string): string {
  const filePath = resolve(baseDir, relativeKey)
  const pathFromBase = relative(baseDir, filePath)
  if (!pathFromBase || pathFromBase === '..' || pathFromBase.startsWith(`..${sep}`) || resolve(baseDir) === filePath) {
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
