import { appendFileSync, readFileSync } from 'node:fs'
import { relative } from 'node:path'
import { pathToFileURL } from 'node:url'

const signed = n => n > 0 ? '+' + n : String(n)
const cell = value => String(value).replace(/[\r\n|`<>]/g, ' ')

function collect(report) {
  const files = new Map()
  let tests = 0
  for (const language of report) {
    for (const file of language.Files) {
      if (!['ts', 'tsx'].includes(file.Extension) || file.Filename.endsWith('.d.ts')) continue
      const path = file.Location.replaceAll('\\', '/').replace(/^.*?\bsrc\//, '')
      if (path.startsWith('test/') || file.Filename.includes('.test.')) {
        tests += file.Code
      } else {
        files.set(path, file)
      }
    }
  }
  if (!files.size) throw new Error('対象の実装ファイルがありません。scc の入力パスを確認してください。')
  const sum = key => [...files.values()].reduce((total, f) => total + f[key], 0)
  return {
    files,
    metrics: {
      '実装ファイル数': files.size, '実装コード行': sum('Code'),
      '実装の複雑度': sum('Complexity'), 'テストコード行': tests
    }
  }
}

function fileChanges(before, after) {
  const changes = []
  const empty = { Code: 0, Complexity: 0 }
  for (const path of new Set([...before.keys(), ...after.keys()])) {
    const prev = before.get(path) ?? empty
    const next = after.get(path) ?? empty
    const code = next.Code - prev.Code
    const complexity = next.Complexity - prev.Complexity
    if (code || complexity) changes.push({ path, code, complexity })
  }
  return changes
}

export function compare(before, after) {
  const a = collect(before)
  const b = collect(after)
  const lines = [
    '## scc 4.1.0 ｜ PR取り込み前後',
    '', '対象は apps/web-next/src の TypeScript と TSX。型宣言を除き、.test. を含むファイルと src/test/ は別集計。',
    '', '| 指標 | Before | After | 増減 |', '|---|---:|---:|---:|'
  ]
  for (const [name, value] of Object.entries(a.metrics)) {
    const next = b.metrics[name]
    lines.push(`| ${name} | ${value} | ${next} | ${signed(next - value)} |`)
  }
  const changes = fileChanges(a.files, b.files)
  if (changes.length) {
    lines.push('', '### 実装の変化上位10件（複雑度の増減幅順）', '',
      '| ファイル | コード行増減 | 複雑度増減 |', '|---|---:|---:|')
    changes.sort((x, y) => Math.abs(y.complexity) - Math.abs(x.complexity) || Math.abs(y.code) - Math.abs(x.code))
    for (const f of changes.slice(0, 10)) {
      lines.push(`| \`${cell(f.path)}\` | ${signed(f.code)} | ${signed(f.complexity)} |`)
    }
  }
  return lines.join('\n')
}

function complexityEntry(file, issue) {
  const match = issue.message.match(/^(.*?) has a complexity of (\d+)/)
  return {
    location: relative(process.cwd(), file.filePath) + ':' + issue.line,
    name: match?.[1] ?? issue.message,
    score: Number(match?.[2] ?? 0)
  }
}

export function lintSummary(results) {
  const functions = []
  let errors = 0
  let warnings = 0
  for (const file of results) {
    errors += file.errorCount
    warnings += file.warningCount
    for (const issue of file.messages) {
      if (issue.ruleId !== 'complexity') continue
      functions.push(complexityEntry(file, issue))
    }
  }
  const lines = ['## ESLint', '', `エラー ${errors}件、警告 ${warnings}件。複雑度の警告は ${functions.length}件。`]
  if (functions.length) {
    lines.push('', '### 関数の循環的複雑度 上位10件', '',
      '| ファイルと行 | 関数 | 複雑度 |', '|---|---|---:|')
    functions.sort((a, b) => b.score - a.score)
    for (const f of functions.slice(0, 10)) {
      lines.push(`| \`${cell(f.location)}\` | \`${cell(f.name)}\` | ${f.score || '—'} |`)
    }
  }
  return lines.join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, ...paths] = process.argv.slice(2)
  const reports = paths.map(path => JSON.parse(readFileSync(path, 'utf8')))
  let summary
  if (mode === 'scc') {
    summary = compare(...reports)
  } else if (mode === 'eslint') {
    const { ESLint } = await import('eslint')
    const formatter = await new ESLint().loadFormatter('stylish')
    console.log(await formatter.format(reports[0]))
    summary = lintSummary(reports[0])
  } else {
    throw new Error('Specify scc or eslint')
  }
  console.log(summary)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n\n')
}
