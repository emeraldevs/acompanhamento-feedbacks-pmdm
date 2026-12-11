import { isReportInput, isReportRecord, type ReportRecord } from '../utils/relatorios'

export default defineEventHandler(async (event): Promise<ReportRecord> => {
  const body: unknown = await readBody(event)

  if (!isReportInput(body)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Os dados do relatório são inválidos'
    })
  }

  const db = event.context.cloudflare?.env?.DB

  if (!db) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Service Unavailable',
      message: 'Banco de dados D1 indisponível para salvar o relatório'
    })
  }

  try {
    const result = await db.prepare(
      'INSERT INTO relatorios (autor, periodo, total_feedbacks, nota_media, lidos, nao_lidos, conteudo) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id, autor, created_at, periodo, total_feedbacks, nota_media, lidos, nao_lidos, conteudo'
    ).bind(
      body.autor.trim(),
      body.periodo,
      body.total_feedbacks,
      body.nota_media,
      body.lidos,
      body.nao_lidos,
      body.conteudo
    ).first()

    if (!isReportRecord(result)) {
      throw new Error('D1 did not return the saved report')
    }

    setResponseHeader(event, 'Cache-Control', 'no-store')
    return result
  } catch (error) {
    console.error('Erro ao salvar relatório:', error instanceof Error ? error.message : 'Unknown error')

    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error',
      message: 'Falha ao salvar relatório'
    })
  }
})
