export interface ReportRecord {
  id: number
  autor: string
  created_at: string
  periodo: string
  total_feedbacks: number
  nota_media: string
  lidos: number
  nao_lidos: number
  conteudo: string
}

export interface ReportInput {
  autor: string
  periodo: string
  total_feedbacks: number
  nota_media: string
  lidos: number
  nao_lidos: number
  conteudo: string
}

export const reportDatabaseFailure = (error: unknown, action: string) => {
  const detail = error instanceof Error ? error.message : ''

  if (/no such table:\s*(?:main\.)?relatorios\b/i.test(detail)) {
    return {
      statusCode: 503,
      statusMessage: 'Service Unavailable',
      message: 'A tabela de relatórios não existe no D1. Execute `corepack pnpm dlx wrangler d1 migrations apply feedback_db --remote` no projeto para criá-la.'
    }
  }

  return {
    statusCode: 500,
    statusMessage: 'Internal Server Error',
    message: `Falha ao ${action} relatório`
  }
}

export const isReportRecord = (value: unknown): value is ReportRecord => {
  if (typeof value !== 'object' || value === null) return false
  const report = value as Record<string, unknown>

  return (
    typeof report.id === 'number'
    && Number.isSafeInteger(report.id)
    && typeof report.autor === 'string'
    && report.autor.trim().length > 0
    && typeof report.created_at === 'string'
    && !Number.isNaN(Date.parse(report.created_at))
    && typeof report.periodo === 'string'
    && typeof report.total_feedbacks === 'number'
    && Number.isSafeInteger(report.total_feedbacks)
    && report.total_feedbacks >= 0
    && typeof report.nota_media === 'string'
    && /^\d{1,2}(,\d)?$/.test(report.nota_media)
    && typeof report.lidos === 'number'
    && Number.isSafeInteger(report.lidos)
    && report.lidos >= 0
    && typeof report.nao_lidos === 'number'
    && Number.isSafeInteger(report.nao_lidos)
    && report.nao_lidos >= 0
    && report.lidos + report.nao_lidos === report.total_feedbacks
    && typeof report.conteudo === 'string'
  )
}

export const isReportInput = (value: unknown): value is ReportInput => {
  if (typeof value !== 'object' || value === null) return false
  const report = value as Record<string, unknown>

  return (
    typeof report.autor === 'string'
    && report.autor.trim().length > 0
    && report.autor.trim().length <= 120
    && typeof report.periodo === 'string'
    && report.periodo.length > 0
    && report.periodo.length <= 120
    && typeof report.total_feedbacks === 'number'
    && Number.isSafeInteger(report.total_feedbacks)
    && report.total_feedbacks >= 0
    && typeof report.nota_media === 'string'
    && /^\d{1,2}(,\d)?$/.test(report.nota_media)
    && typeof report.lidos === 'number'
    && Number.isSafeInteger(report.lidos)
    && report.lidos >= 0
    && typeof report.nao_lidos === 'number'
    && Number.isSafeInteger(report.nao_lidos)
    && report.nao_lidos >= 0
    && report.lidos + report.nao_lidos === report.total_feedbacks
    && typeof report.conteudo === 'string'
    && report.conteudo.length <= 100_000
  )
}
