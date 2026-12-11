import { isReportRecord, type ReportRecord } from '../utils/relatorios'

export default defineEventHandler(async (event): Promise<ReportRecord[]> => {
  const db = event.context.cloudflare?.env?.DB

  if (!db) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Service Unavailable',
      message: 'Banco de dados D1 indisponível para consultar os relatórios'
    })
  }

  try {
    const result = await db.prepare(
      'SELECT id, autor, created_at, periodo, total_feedbacks, nota_media, lidos, nao_lidos, conteudo FROM relatorios ORDER BY created_at DESC'
    ).all()

    if (!Array.isArray(result.results)) {
      throw new Error('Invalid database response format')
    }

    const reports = result.results.filter(isReportRecord)
    if (reports.length !== result.results.length) {
      throw new Error('D1 returned rows with an unexpected report schema')
    }

    setResponseHeader(event, 'Cache-Control', 'no-store')
    return reports
  } catch (error) {
    console.error('Erro ao buscar histórico de relatórios:', error instanceof Error ? error.message : 'Unknown error')

    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error',
      message: 'Falha ao buscar histórico de relatórios'
    })
  }
})
