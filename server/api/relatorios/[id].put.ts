import { isReportRecord, type ReportRecord } from '../../utils/relatorios'

export default defineEventHandler(async (event): Promise<ReportRecord> => {
  const idValue = getRouterParam(event, 'id')
  const id = Number(idValue)

  if (!idValue || !Number.isSafeInteger(id) || id < 1) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Identificador de relatório inválido'
    })
  }

  const body: unknown = await readBody(event)
  const conteudo = typeof body === 'object' && body !== null && 'conteudo' in body
    ? body.conteudo
    : undefined

  if (typeof conteudo !== 'string' || conteudo.length > 100_000) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'O conteúdo do relatório é inválido'
    })
  }

  const db = event.context.cloudflare?.env?.DB

  if (!db) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Service Unavailable',
      message: 'Banco de dados D1 indisponível para atualizar o relatório'
    })
  }

  try {
    await db.prepare(
      'UPDATE relatorios SET conteudo = ? WHERE id = ?'
    ).bind(conteudo, id).run()

    const result = await db.prepare(
      'SELECT id, autor, created_at, periodo, total_feedbacks, nota_media, lidos, nao_lidos, conteudo FROM relatorios WHERE id = ?'
    ).bind(id).first()

    if (!isReportRecord(result)) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Not Found',
        message: 'Relatório não encontrado'
      })
    }

    setResponseHeader(event, 'Cache-Control', 'no-store')
    return result
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'statusCode' in error) {
      throw error
    }

    console.error('Erro ao atualizar relatório:', error instanceof Error ? error.message : 'Unknown error')

    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error',
      message: 'Falha ao atualizar relatório'
    })
  }
})
