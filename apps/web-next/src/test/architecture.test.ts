// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs'
import { posix } from 'node:path'
import { preProcessFile } from 'typescript'
import { expect, it } from 'vitest'

// 静的な import / export を対象に、相対パスと @/ を同じ src 基準に揃える。
function dependencies(file: string) {
  const source = readFileSync('src/' + file, 'utf8')
  return preProcessFile(source).importedFiles.map(({ fileName }) =>
    fileName.startsWith('.') ? posix.join(posix.dirname(file), fileName) : fileName.replace(/^@\//, '')
  )
}

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .map(path => path.replaceAll('\\', '/'))
  .filter(path => /\.tsx?$/.test(path) && !/\.test\.|\.d\.ts$|^test\//.test(path))
const imports = files.map(file => ({ file, refs: dependencies(file) }))

it('画面・Route Handler はDBクライアントを直接参照しない', () => {
  for (const { file, refs } of imports) {
    if (!/^app\/(.*\/)?(page|route)\.tsx?$/.test(file)) continue
    expect(refs.filter(ref => /^(lib\/prisma|shared\/db\/|@prisma\/)/.test(ref)), file).toEqual([])
  }
})

it('共通基盤・ドメイン・永続化層の依存方向を保つ', () => {
  for (const { file, refs } of imports) {
    if (file.startsWith('shared/')) {
      expect(refs.filter(ref => /^(features|app)\//.test(ref)), file).toEqual([])
    }
    if (file.includes('/domain/')) {
      expect(refs.filter(ref => /^(react|next|@prisma|lib\/prisma|shared\/db|lib\/server)(\/|$)/.test(ref)), file).toEqual([])
    }
    if (file.includes('/infrastructure/')) {
      expect(refs.filter(ref => /\/(application|hooks|components|ui)(\/|$)/.test(ref)), file).toEqual([])
    }
  }
})

it('機能間の参照を公開入口に限定し、循環を作らない', () => {
  const graph = new Map<string, Set<string>>()
  for (const { file, refs } of imports) {
    const owner = file.match(/^features\/([^/]+)\//)?.[1]
    for (const ref of refs) {
      if (!ref.startsWith('features/')) continue
      const [, target, ...path] = ref.split('/')
      if (owner === target) continue
      expect(path, file + ' → ' + ref).toHaveLength(1)
      if (!owner) continue
      if (!graph.has(owner)) graph.set(owner, new Set())
      graph.get(owner)!.add(target)
    }
  }
  function visit(name: string, path: string[]) {
    expect(path, [...path, name].join(' → ')).not.toContain(name)
    for (const target of graph.get(name) ?? []) visit(target, [...path, name])
  }
  for (const name of graph.keys()) visit(name, [])
})

it('Prismaの旧入口は共通DBクライアントだけを参照する', () => {
  expect(dependencies('lib/prisma.ts')).toEqual(['shared/db/prisma'])
})
