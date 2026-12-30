'use client'

import Image from 'next/image'
import { useState } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'

interface ImageGalleryProps {
  /** 画像URL配列 */
  images: string[]
  /** 編集モード */
  editable?: boolean
  /** 削除コールバック */
  onDelete?: (url: string) => void
}

export default function ImageGallery({
  images,
  editable = false,
  onDelete
}: ImageGalleryProps) {
  const [selected, setSelected] = useState<string | null>(null)
  if (!images.length) return null
  const index = selected === null ? -1 : images.indexOf(selected)

  function remove(url: string) {
    if (!confirm('この画像を削除しますか？')) return
    onDelete?.(url)
    setSelected(null)
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {images.map((url, i) => (
          <div key={url} className="relative group">
            <button type="button" className="relative block w-full h-64" onClick={() => setSelected(url)}>
              <Image fill unoptimized src={url} alt={`画像 ${i + 1}`}
                className="object-contain bg-gray-100 rounded-lg hover:opacity-90 transition-opacity" />
            </button>
            {editable && onDelete && (
              <button type="button" aria-label={`画像 ${i + 1} を削除`} onClick={() => remove(url)}
                className="absolute top-2 right-2 bg-red-600 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity hover:bg-red-700">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>
      {index >= 0 && <ImageViewer images={images} index={index} select={setSelected} />}
    </>
  )
}

interface ViewerProps {
  images: string[]
  index: number
  select: (url: string | null) => void
}

function ImageViewer({ images, index, select }: ViewerProps) {
  const move = (step: number) => select(images[(index + step + images.length) % images.length])
  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape') select(null)
    if (event.key === 'ArrowLeft') move(-1)
    if (event.key === 'ArrowRight') move(1)
  }

  return (
    <div role="dialog" aria-label="画像の拡大表示" aria-modal="true"
      className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center"
      onClick={event => { if (event.target === event.currentTarget) select(null) }}
      onKeyDown={onKeyDown}>
      <button type="button" autoFocus aria-label="閉じる" onClick={() => select(null)}
        className="absolute top-4 right-4 text-white hover:text-gray-300 z-10">
        <X className="h-8 w-8" />
      </button>
      <div className="max-w-7xl max-h-full p-4">
        <Image unoptimized width={1280} height={960} src={images[index]} alt={`画像 ${index + 1}`}
          className="w-auto h-auto max-w-full max-h-[90vh] object-contain mx-auto" />
        <p className="text-center mt-4 text-white text-sm">{index + 1} / {images.length}</p>
      </div>
      {images.length > 1 && (
        <>
          <button type="button" aria-label="前の画像" onClick={() => move(-1)}
            className="absolute left-4 text-white hover:text-gray-300 z-10">
            <ChevronLeft className="h-12 w-12" />
          </button>
          <button type="button" aria-label="次の画像" onClick={() => move(1)}
            className="absolute right-4 text-white hover:text-gray-300 z-10">
            <ChevronRight className="h-12 w-12" />
          </button>
        </>
      )}
    </div>
  )
}
