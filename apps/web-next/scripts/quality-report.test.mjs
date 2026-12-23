import assert from 'node:assert/strict'
import test from 'node:test'
import { compare, lintSummary } from './quality-report.mjs'

function file(path, Code, Complexity) {
  const Filename = path.split('/').at(-1)
  return { Location: path, Filename, Extension: Filename.split('.').at(-1), Code, Complexity }
}

test('実装とテストを分離し、追加・削除とパスの違いを扱う', () => {
  const before = [{ Files: [
    file('/tmp/base/apps/web-next/src/page.tsx', 50, 7),
    file('/tmp/base/apps/web-next/src/old.ts', 4, 2),
    file('/tmp/base/apps/web-next/src/test/setup.ts', 5, 0)
  ] }]
  const after = [{ Files: [
    file('src/page.tsx', 45, 3), file('src/new.ts', 6, 1), file('src/page.test.tsx', 8, 1),
    file('src/env.d.ts', 20, 2), file('src/style.css', 40, 7)
  ] }]
  const result = compare(before, after)
  assert.ok(result.includes('| 実装コード行 | 54 | 51 | -3 |'))
  assert.ok(result.includes('| 実装の複雑度 | 9 | 4 | -5 |'))
  assert.ok(result.includes('| テストコード行 | 5 | 8 | +3 |'))
  assert.ok(result.includes('| `page.tsx` | -5 | -4 |'))
  assert.ok(result.includes('| `old.ts` | -4 | -2 |'))
  assert.ok(result.includes('| `new.ts` | +6 | +1 |'))
  assert.doesNotMatch(compare(after, after), /実装の変化/)
})

test('空のレポートを削減と誤認しない', () => {
  assert.throws(() => compare([], []), /対象の実装ファイル/)
})

test('複雑度の警告だけを数値で降順に表示する', () => {
  const result = lintSummary([{
    filePath: 'src/example.ts', warningCount: 3, errorCount: 0,
    messages: [
      { line: 5, ruleId: 'complexity', message: "Function 'small' has a complexity of 12." },
      { line: 8, ruleId: 'complexity', message: 'Arrow function has a complexity of 101.' },
      { line: 9, ruleId: 'max-depth', message: 'not complex' }
    ]
  }])
  assert.match(result, /複雑度の警告は 2件/)
  assert.match(result, /example.ts:8.*101.*example.ts:5.*12/s)
  assert.doesNotMatch(result, /not complex/)
})
