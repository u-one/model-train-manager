'use client'

import { useAdminResource } from '@/features/admin/ui'
import { Package, Car, Users, Database, Tags } from 'lucide-react'
import type { AdminStatsApiOutput } from '@/features/admin/contracts'

export default function AdminDashboard() {
  const { data: stats, loading } = useAdminResource('stats')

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
        <h1 className="text-3xl font-bold text-gray-900">管理ダッシュボード</h1>
        <p className="text-gray-600 mt-2">
          システム全体の統計情報と管理機能へのアクセス
        </p>
      </div>

      <StatsCards stats={stats} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <QuickActions />
        <TagStats stats={stats} />
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            システム情報
          </h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-600">データベース</p>
              <p className="text-lg text-gray-900">Supabase PostgreSQL</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">最終更新</p>
              <p className="text-lg text-gray-900">
                {new Date().toLocaleDateString('ja-JP')}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">バージョン</p>
              <p className="text-lg text-gray-900">Phase 2.12</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatsCards({ stats }: { stats?: AdminStatsApiOutput }) {
  const statCards = [
    { title: '総製品数', value: stats?.totalProducts, icon: Package, color: 'bg-blue-500' },
    { title: '総保有車両数', value: stats?.totalOwnedVehicles, icon: Car, color: 'bg-green-500' },
    { title: '総ユーザー数', value: stats?.totalUsers, icon: Users, color: 'bg-purple-500' },
    { title: '最近のインポート', value: stats?.recentImports, icon: Database, color: 'bg-orange-500' }
  ]
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {statCards.map((card) => {
        const Icon = card.icon
        return (
          <div
            key={card.title}
            className="bg-white rounded-lg shadow p-6"
          >
            <div className="flex items-center">
              <div className={`${card.color} p-3 rounded-lg`}>
                <Icon className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  {card.title}
                </p>
                <p className="text-2xl font-semibold text-gray-900">
                  {(card.value ?? 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function QuickActions() {
  const actions = [
    { title: '製品管理', description: '製品の一覧・削除', path: 'products', icon: Package, color: 'text-blue-500' },
    { title: '保有車両管理', description: '保有車両の一覧・削除', path: 'owned-vehicles', icon: Car, color: 'text-green-500' },
    { title: 'ユーザー管理', description: 'ユーザー一覧・統計', path: 'users', icon: Users, color: 'text-purple-500' },
    { title: 'タグ管理', description: 'タグの作成・編集・削除', path: 'tags', icon: Tags, color: 'text-indigo-500' }
  ]
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        クイックアクション
      </h2>
      <div className="space-y-3">
        {actions.map(({ title, description, path, icon: Icon, color }) => (
          <a
            key={path}
            href={'/admin/' + path}
            className="block p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center">
              <Icon className={'h-5 w-5 mr-3 ' + color} />
              <div>
                <p className="font-medium text-gray-900">{title}</p>
                <p className="text-sm text-gray-600">{description}</p>
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  )
}

function TagStats({ stats }: { stats?: AdminStatsApiOutput }) {
  const { totalTags = 0, taggedProducts = 0, totalProducts = 0 } = stats ?? {}
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        タグ統計
      </h2>
      <div className="space-y-4">
        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
          <span className="text-sm font-medium text-gray-600">総タグ数</span>
          <span className="text-lg font-semibold text-gray-900">
            {totalTags}
          </span>
        </div>
        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
          <span className="text-sm font-medium text-gray-600">タグ付き製品数</span>
          <span className="text-lg font-semibold text-gray-900">
            {taggedProducts}
          </span>
        </div>
        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
          <span className="text-sm font-medium text-gray-600">タグ付与率</span>
          <span className="text-lg font-semibold text-gray-900">
            {totalProducts && taggedProducts
              ? `${Math.round((taggedProducts / totalProducts) * 100)}%`
              : '0%'}
          </span>
        </div>
      </div>
    </div>
  )
}
