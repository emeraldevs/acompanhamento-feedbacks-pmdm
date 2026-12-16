export interface ReportFileData {
  author: string
  createdAt: string
  period: string
  total: number
  average: string
  read: number
  unread: number
  content: string
}

export const getReportErrorMessage = (error: unknown, fallback: string): string => {
  if (typeof error !== 'object' || error === null) return fallback

  const data = 'data' in error ? error.data : undefined
  if (
    typeof data === 'object'
    && data !== null
    && 'message' in data
    && typeof data.message === 'string'
  ) {
    return data.message
  }

  return fallback
}

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\'': '&#39;'
  })[character] ?? character)

export const downloadReportFile = (report: ReportFileData) => {
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Relatório de acompanhamento de feedbacks</title>
  <style>
    body { max-width: 800px; margin: 40px auto; padding: 0 24px; color: #111827; font: 16px/1.6 Arial, sans-serif; }
    h1 { margin-bottom: 8px; }
    header { border-bottom: 2px solid #059669; padding-bottom: 20px; }
    .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 24px 0; }
    .metric { border: 1px solid #d1d5db; border-radius: 8px; padding: 12px; }
    .metric strong { display: block; font-size: 22px; }
    .content { white-space: pre-wrap; }
    @media print { body { margin: 0 auto; } }
    @media (max-width: 600px) { .summary { grid-template-columns: repeat(2, 1fr); } }
  </style>
</head>
<body>
  <header>
    <p>Relatório de acompanhamento</p>
    <h1>Feedbacks dos usuários</h1>
    <p>Período: ${escapeHtml(report.period)}</p>
    <p>Autor: ${escapeHtml(report.author)}</p>
    <p>Gerado em: ${escapeHtml(report.createdAt)}</p>
  </header>
  <section class="summary">
    <div class="metric">Registros<strong>${report.total}</strong></div>
    <div class="metric">Nota média<strong>${escapeHtml(report.average)}</strong></div>
    <div class="metric">Lidos<strong>${report.read}</strong></div>
    <div class="metric">Não lidos<strong>${report.unread}</strong></div>
  </section>
  <h2>Análises e observações</h2>
  <div class="content">${escapeHtml(report.content)}</div>
</body>
</html>`
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `relatorio-feedbacks-${new Date().toISOString().slice(0, 10)}.html`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
