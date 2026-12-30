import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { isCSVFile, type ParsedCSVResult } from './parser'
import { getAuthContext } from '@/lib/server/auth'
import { ApiError, apiErrorJson, apiErrorResponse } from '@/lib/server/api-errors'

async function readCSV(request: NextRequest) {
  const file = (await request.formData()).get('file')
  if (!file || typeof file === 'string') throw new ApiError('ファイルが選択されていません', 400, 'VALIDATION_ERROR')
  if (!isCSVFile(file)) throw new ApiError('CSVファイルを選択してください', 400, 'VALIDATION_ERROR')
  return file.text()
}

export function csvImportHandler<T>(
  label: string,
  parse: (text: string) => ParsedCSVResult<T>,
  save: (rows: T[], userId: number, warnings: string[]) => Promise<unknown>
) {
  return async function POST(request: NextRequest) {
    try {
      const auth = await getAuthContext()
      if (!auth.session?.user?.email) return apiErrorJson('ログインが必要です', 401, 'UNAUTHENTICATED')
      if (!auth.user) return apiErrorJson('ユーザーが見つかりません', 404, 'NOT_FOUND')

      const { data, errors, skippedRows, warnings = [] } = parse(await readCSV(request))
      if (errors.length) {
        return apiErrorJson('CSVファイルの解析でエラーが発生しました', 400, 'VALIDATION_ERROR', { errors, skippedRows })
      }
      const results = await save(data, auth.user.id, warnings)
      return NextResponse.json({ message: 'インポート処理が完了しました', results })
    } catch (error) {
      return apiErrorResponse(error, label + 'CSVを取り込めませんでした')
    }
  }
}
