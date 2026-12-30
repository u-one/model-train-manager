import { StorageProvider, UploadOptions, UploadResult, StorageItem, StorageMetadata } from './interface'
import { writeFile, unlink, readdir, stat, mkdir } from 'fs/promises'
import { dirname, join, relative, sep } from 'path'
import { getRelativeKey, resolveFilePath, uploadKey } from './local-path'

/**
 * ローカルファイルシステムストレージプロバイダー
 * 開発環境用
 */
export class LocalStorage implements StorageProvider {
  private baseDir: string
  private baseUrl: string

  constructor() {
    // public/uploads ディレクトリに保存
    this.baseDir = join(process.cwd(), 'public', 'uploads')
    this.baseUrl = '/uploads'
  }

  async upload(file: File | Buffer, options: UploadOptions): Promise<UploadResult> {
    try {
      const relativeKey = uploadKey(options)
      const filePath = resolveFilePath(relativeKey, this.baseDir)
      await mkdir(dirname(filePath), { recursive: true })

      // ファイルを保存
      let buffer: Buffer
      if (file instanceof File) {
        const arrayBuffer = await file.arrayBuffer()
        buffer = Buffer.from(arrayBuffer)
      } else {
        buffer = file
      }

      await writeFile(filePath, buffer)

      const size = file instanceof File ? file.size : file.length

      return {
        url: `${this.baseUrl}/${relativeKey.split('/').map(encodeURIComponent).join('/')}`,
        key: relativeKey,
        size,
        uploadedAt: new Date(),
      }
    } catch (error) {
      console.error('Local storage upload error:', error)
      throw new Error(`Failed to upload file: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const relativeKey = getRelativeKey(key, this.baseUrl)
      const filePath = resolveFilePath(relativeKey, this.baseDir)
      await unlink(filePath)
    } catch (error) {
      console.error('Local storage delete error:', error)
      throw new Error(`Failed to delete file: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async list(prefix?: string): Promise<StorageItem[]> {
    try {
      const items: StorageItem[] = []
      const visit = async (directory: string): Promise<void> => {
        const entries = await readdir(directory, { withFileTypes: true })
        for (const entry of entries) {
          const filePath = join(directory, entry.name)
          if (entry.isDirectory()) {
            await visit(filePath)
            continue
          }
          if (!entry.isFile()) continue

          const key = relative(this.baseDir, filePath)
          const normalizedKey = key.split(sep).join('/')
          if (prefix && !normalizedKey.startsWith(prefix)) continue

          const stats = await stat(filePath)
          items.push({
            key: normalizedKey,
            url: `${this.baseUrl}/${normalizedKey.split('/').map(encodeURIComponent).join('/')}`,
            size: stats.size,
            uploadedAt: stats.mtime,
          })
        }
      }
      await visit(this.baseDir)

      return items
    } catch (error) {
      console.error('Local storage list error:', error)
      return []
    }
  }

  async getMetadata(key: string): Promise<StorageMetadata> {
    try {
      const relativeKey = getRelativeKey(key, this.baseUrl)
      const filePath = resolveFilePath(relativeKey, this.baseDir)
      const stats = await stat(filePath)
      const normalizedKey = relativeKey.split(sep).join('/')

      return {
        key: normalizedKey,
        url: `${this.baseUrl}/${normalizedKey.split('/').map(encodeURIComponent).join('/')}`,
        size: stats.size,
        uploadedAt: stats.mtime,
        contentType: this.getContentType(normalizedKey),
      }
    } catch (error) {
      console.error('Local storage getMetadata error:', error)
      throw new Error(`Failed to get metadata: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private getContentType(filename: string): string {
    const ext = filename.split('.').pop()?.toLowerCase()
    const mimeTypes: Record<string, string> = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
    }
    return mimeTypes[ext || ''] || 'application/octet-stream'
  }
}
