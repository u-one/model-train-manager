'use client'

import { useState } from 'react'
import { AdminPager } from '@/components/admin/AdminListControls'
import { useAdminTags } from '@/features/tags/ui'
import { Search, Plus, Edit2, Trash2, X } from 'lucide-react'
import { TAG_CATEGORIES, getCategoryLabel } from '@/constants/tags'
import type { AdminTagApiOutput } from '@/lib/contracts/api'

export default function AdminTags() {
  const { tags, loading, failed, categoryFilter, setCategoryFilter, page, setPage, total, limit, fetchTags } = useAdminTags()
  const [searchTerm, setSearchTerm] = useState('')
  // モーダル状態
  const [dialog, setDialog] = useState<
    { mode: '作成' } | { mode: '編集' | '削除'; tag: AdminTagApiOutput } | null
  >(null)

  // フォーム状態
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: ''
  })
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const filteredTags = tags.filter(tag =>
    tag.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleCreateClick = () => {
    setFormData({ name: '', category: '', description: '' })
    setFormError('')
    setDialog({ mode: '作成' })
  }

  const handleEditClick = (tag: AdminTagApiOutput) => {
    setFormData({
      name: tag.name,
      category: tag.category,
      description: tag.description || ''
    })
    setFormError('')
    setDialog({ mode: '編集', tag })
  }

  const handleDeleteClick = (tag: AdminTagApiOutput) => {
    setDialog({ mode: '削除', tag })
  }

  const editing = dialog?.mode === '編集' && dialog.tag
  const action = editing ? '更新' : '作成'
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (submitting) return
    setFormError('')
    if (!formData.name || !formData.category) {
      setFormError('名前とカテゴリは必須です')
      return
    }
    setSubmitting(true)
    try {
      const response = await fetch(editing ? `/api/tags/${editing.id}` : '/api/tags', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      if (!response.ok) {
        const data = await response.json()
        setFormError(data.error || `タグの${action}に失敗しました`)
        return
      }
      closeForm()
      void fetchTags()
    } catch (error) {
      console.error('Tag save error:', error)
      setFormError(`タグの${action}中にエラーが発生しました`)
    } finally {
      setSubmitting(false)
    }
  }

  const closeForm = () => {
    setDialog(null)
  }

  const handleDelete = async () => {
    if (dialog?.mode !== '削除') return

    setSubmitting(true)
    try {
      const response = await fetch(`/api/tags/${dialog.tag.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        setDialog(null)
        fetchTags()
      } else {
        const data = await response.json()
        alert(data.error || 'タグの削除に失敗しました')
      }
    } catch (error) {
      console.error('Tag deletion error:', error)
      alert('タグの削除中にエラーが発生しました')
    } finally {
      setSubmitting(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div>
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-gray-900">タグ管理</h1>
          <button
            onClick={handleCreateClick}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            <Plus className="h-5 w-5" />
            <span>新規作成</span>
          </button>
        </div>

        {/* フィルタバー */}
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="タグを検索..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value)
              setPage(1)
            }}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">すべてのカテゴリ</option>
            {TAG_CATEGORIES.map(cat => (
              <option key={cat.value} value={cat.value}>{cat.label}</option>
            ))}
          </select>
        </div>
      </div>

      <TagTable loading={loading} failed={failed} retry={fetchTags} filteredTags={filteredTags}
        handleEditClick={handleEditClick} handleDeleteClick={handleDeleteClick} />

      <AdminPager page={page} totalPages={totalPages} changePage={setPage} disabled={false} />

      {/* 作成・編集モーダル */}
      {dialog && dialog.mode !== '削除' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">タグを{dialog.mode}</h2>
              <button
                disabled={submitting}
                onClick={closeForm}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {formError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-600 text-sm">
                  {formError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    名前 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    maxLength={50}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    カテゴリ <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">選択してください</option>
                    {TAG_CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    説明
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  disabled={submitting}
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                  disabled={submitting}
                >
                  {action}{submitting && '中...'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 削除確認ダイアログ */}
      {dialog?.mode === '削除' && (
        <TagDeleteDialog selectedTag={dialog.tag} submitting={submitting}
          handleDelete={handleDelete} onClose={closeForm} />
      )}
    </div>
  )
}

function TagDeleteDialog({ selectedTag, submitting, handleDelete, onClose }: {
  selectedTag: AdminTagApiOutput
  submitting: boolean
  handleDelete: () => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-bold text-gray-900 mb-4">タグを削除</h2>
        <p className="text-gray-700 mb-4">
          タグ「{selectedTag.name}」を削除してもよろしいですか？
        </p>
        {selectedTag._count && selectedTag._count.productTags > 0 && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md text-yellow-800 text-sm">
            ⚠️ このタグは{selectedTag._count.productTags}個の製品で使用されています。削除すると製品からも削除されます。
          </div>
        )}
        <div className="flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
            disabled={submitting}
          >
            キャンセル
          </button>
          <button
            onClick={handleDelete}
            className="px-4 py-2 bg-red-600 text-white rounded-md text-sm font-medium hover:bg-red-700 disabled:opacity-50"
            disabled={submitting}
          >
            {submitting ? '削除中...' : '削除'}
          </button>
        </div>
      </div>
    </div>
  )
}

function TagTable({ loading, failed, retry, filteredTags, handleEditClick, handleDeleteClick }: {
  loading: boolean
  failed: boolean
  retry: () => void
  filteredTags: AdminTagApiOutput[]
  handleEditClick: (tag: AdminTagApiOutput) => void
  handleDeleteClick: (tag: AdminTagApiOutput) => void
}) {
  if (failed) return <TagLoadError retry={retry} />
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      {loading ? (
        <div className="p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : filteredTags.length === 0 ? (
        <div className="p-8 text-center text-gray-500">
          タグが見つかりません
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {['ID', '名前', 'カテゴリ', '説明', '使用数', '操作'].map(label => (
                  <th key={label} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredTags.map((tag) => (
                <tr key={tag.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {tag.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {tag.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                      {getCategoryLabel(tag.category)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                    {tag.description || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {tag._count ? `${tag._count.productTags}製品` : '未取得'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      aria-label={tag.name + 'を編集'}
                      onClick={() => handleEditClick(tag)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      aria-label={tag.name + 'を削除'}
                      onClick={() => handleDeleteClick(tag)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function TagLoadError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="p-8 text-center text-red-700">
      タグ一覧の取得に失敗しました。
      <button type="button" onClick={retry} className="ml-2 underline">再試行</button>
    </div>
  )
}
