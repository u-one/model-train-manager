import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { AdminTagApiOutput } from '@/lib/contracts/api'

type TagDialog = { mode: '作成' } | { mode: '編集' | '削除'; tag: AdminTagApiOutput }

const emptyForm = { name: '', category: '', description: '' }

async function sendTag(dialog: TagDialog, form: typeof emptyForm, signal: AbortSignal) {
  const url = dialog.mode === '作成' ? '/api/tags' : '/api/tags/' + dialog.tag.id
  if (dialog.mode === '削除') return fetch(url, { signal, method: 'DELETE' })
  return fetch(url, {
    signal,
    method: dialog.mode === '編集' ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(form)
  })
}

async function saveTag(dialog: TagDialog, form: typeof emptyForm, signal: AbortSignal): Promise<string | undefined> {
  const operation = dialog.mode === '編集' ? '更新' : dialog.mode
  try {
    const response = await sendTag(dialog, form, signal)
    if (response.ok) return
    const data = await response.json()
    return data.error || `タグの${operation}に失敗しました`
  } catch (error) {
    if (!signal.aborted) console.error('Tag request error:', error)
    return `タグの${operation}中にエラーが発生しました`
  }
}

export function useTagDialog(onSaved: () => void) {
  const [dialog, setDialog] = useState<TagDialog | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])

  const openDialog = (next: TagDialog) => {
    if (active.current) return
    setFormData(next.mode === '編集' ? {
      name: next.tag.name,
      category: next.tag.category,
      description: next.tag.description ?? ''
    } : emptyForm)
    setFormError('')
    setDialog(next)
  }

  const action = dialog?.mode === '編集' ? '更新' : '作成'
  const submit = async () => {
    if (!dialog || active.current) return
    const deleting = dialog.mode === '削除'
    if (!deleting && (!formData.name || !formData.category)) {
      setFormError('名前とカテゴリは必須です')
      return
    }

    const controller = new AbortController()
    active.current = controller
    const { signal } = controller
    setFormError('')
    setSubmitting(true)
    const message = await saveTag(dialog, formData, signal)
    active.current = null
    if (signal.aborted) return
    setSubmitting(false)
    if (message) {
      if (deleting) alert(message)
      else setFormError(message)
      return
    }
    setDialog(null)
    onSaved()
  }

  return {
    dialog, action, formData, setFormData, formError, submitting,
    handleCreateClick: () => openDialog({ mode: '作成' }),
    handleEditClick: (tag: AdminTagApiOutput) => openDialog({ mode: '編集', tag }),
    handleDeleteClick: (tag: AdminTagApiOutput) => openDialog({ mode: '削除', tag }),
    closeForm: () => setDialog(null),
    handleSubmit: (event: FormEvent) => {
      event.preventDefault()
      return submit()
    },
    handleDelete: submit
  }
}
