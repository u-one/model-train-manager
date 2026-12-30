import 'server-only'
import { requireAdmin } from '@/lib/admin-auth'
import { createTag, deleteTag, updateTag } from './infrastructure/tags'

export { findTag, listTags } from './infrastructure/tags'

// IDや入力値の検証より先に認可し、管理者だけに変更操作を渡す。
export async function requireTagAdmin() {
  await requireAdmin()
  return { createTag, deleteTag, updateTag }
}
