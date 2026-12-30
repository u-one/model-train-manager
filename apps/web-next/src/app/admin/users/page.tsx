'use client'

import { useState } from 'react'
import { useAdminResource } from '@/features/admin/ui'
import { Search, User, Calendar, Mail } from 'lucide-react'
import Image from 'next/image'
import type { AdminUsersApiOutput } from '@/features/admin/contracts'

type Users = AdminUsersApiOutput['users']

export default function AdminUsers() {
  const { data, loading } = useAdminResource('users')
  const [searchTerm, setSearchTerm] = useState('')
  const users = data?.users ?? []
  const filteredUsers = users.filter(user =>
    (user.name && user.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (user.email && user.email.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">ユーザー管理</h1>
        <p className="text-gray-600 mt-2">
          登録されているユーザーの一覧と統計情報を確認できます
        </p>
      </div>

      {/* 検索バー */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="ユーザー名・メールアドレスで検索"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 w-full"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-4 text-sm text-gray-600">
          <span>全{filteredUsers.length}件</span>
        </div>
      </div>

      <UserTable users={filteredUsers} />
      <UserStats users={users} />
    </div>
  )
}

function UserTable({ users }: { users: Users }) {
  return (
    <div className="bg-white rounded-lg shadow">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {['ユーザー', 'メールアドレス', '保有車両数', '登録日', '最終更新'].map(label => (
                <th key={label} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map(user => <UserRow key={user.id} user={user} />)}
          </tbody>
        </table>
      </div>

      {users.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">該当するユーザーがありません</p>
        </div>
      )}
    </div>
  )
}

function UserRow({ user }: { user: Users[number] }) {
  return (
    <tr className="hover:bg-gray-50">
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center">
          <div className="flex-shrink-0 h-10 w-10">
            {user.image ? (
              <Image
                className="h-10 w-10 rounded-full"
                src={user.image}
                alt=""
                width={40}
                height={40}
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                <User className="h-5 w-5 text-gray-600" />
              </div>
            )}
          </div>
          <div className="ml-4">
            <div className="text-sm font-medium text-gray-900">
              {user.name || '未設定'}
            </div>
            <div className="text-sm text-gray-500">
              ID: {String(user.id).slice(0, 8)}...
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center">
          <Mail className="h-4 w-4 text-gray-400 mr-2" />
          <span className="text-sm text-gray-900">
            {user.email || '未設定'}
          </span>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        <div className="flex items-center">
          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
            {user._count.ownedVehicles}件
          </span>
        </div>
      </td>
      <UserDate date={user.createdAt} />
      <UserDate date={user.updatedAt} />
    </tr>
  )
}

function UserDate({ date }: { date: string }) {
  return (
    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
      <div className="flex items-center">
        <Calendar className="h-4 w-4 text-gray-400 mr-2" />
        <span>
          {new Date(date).toLocaleDateString('ja-JP')}
        </span>
      </div>
    </td>
  )
}

function UserStats({ users }: { users: Users }) {
  const now = new Date()
  const joined = users.filter(user => {
    const created = new Date(user.createdAt)
    return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear()
  })
  const stats = [
    { label: '総ユーザー数', count: users.length, icon: User, color: 'text-blue-500' },
    { label: 'アクティブユーザー', count: users.filter(user => user._count.ownedVehicles > 0).length, icon: Mail, color: 'text-green-500' },
    { label: '今月の新規登録', count: joined.length, icon: Calendar, color: 'text-purple-500' }
  ]
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
      {stats.map(({ label, icon: Icon, color, count }) => (
        <div key={label} className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Icon className={'h-8 w-8 ' + color} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">{label}</p>
              <p className="text-2xl font-semibold text-gray-900">{count}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
