import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { ZodError } from 'zod'
import { AuthorizationError } from '@/lib/admin-auth'
import type { ApiErrorCode } from '@/lib/contracts/api'

export function apiErrorJson(
  message: string,
  status: 400 | 401 | 403 | 404 | 409 | 500,
  code: ApiErrorCode,
  details?: unknown
) {
  return NextResponse.json({ error: message, code, ...(details === undefined ? {} : { details }) }, { status })
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 401 | 403 | 404 | 409,
    readonly code: ApiErrorCode,
    readonly details?: unknown
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const prismaErrors = new Map<string, Parameters<typeof apiErrorJson>>([
  ['P2002', ['同じ値が既に登録されています', 409, 'CONFLICT']],
  ['P2025', ['対象が見つかりません', 404, 'NOT_FOUND']],
  ['P2003', ['関連データが残っているため処理できません', 409, 'CONFLICT']],
  ['P2000', ['入力値が保存可能な長さを超えています', 400, 'VALIDATION_ERROR']]
])

export function describeApiError(error: unknown, fallbackMessage: string): Parameters<typeof apiErrorJson> {
  if (error instanceof AuthorizationError) {
    return [error.message, error.status, error.status === 401 ? 'UNAUTHENTICATED' : 'FORBIDDEN']
  }
  if (error instanceof ApiError) {
    return [error.message, error.status, error.code, error.details]
  }
  if (error instanceof ZodError) {
    return ['入力値を確認してください', 400, 'VALIDATION_ERROR', error.issues.map(issue => ({ path: issue.path, message: issue.message }))]
  }
  if (error instanceof SyntaxError) {
    return ['JSON形式が正しくありません', 400, 'VALIDATION_ERROR']
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = prismaErrors.get(error.code)
    if (mapped) return mapped
  }
  console.error(fallbackMessage, error)
  return [fallbackMessage, 500, 'INTERNAL_ERROR']
}

export function apiErrorResponse(error: unknown, fallbackMessage: string) {
  return apiErrorJson(...describeApiError(error, fallbackMessage))
}
