<script setup lang="ts">
import { downloadReportFile, getReportErrorMessage } from '../utils/report-file'

interface ReportRecord {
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

useHead({
  title: 'Histórico de relatórios',
  meta: [
    {
      name: 'description',
      content: 'Consulte e organize os relatórios gerados para acompanhamento dos feedbacks.'
    }
  ]
})

const searchQuery = ref('')
const selectedReport = ref<ReportRecord | null>(null)
const reportText = ref('')
const savePending = ref(false)
const saveError = ref('')

const {
  data: reports,
  pending,
  error,
  refresh
} = useAsyncData<ReportRecord[]>(
  'historico-relatorios',
  () => $fetch('/api/relatorios'),
  {
    default: () => []
  }
)

const reportList = computed(() => reports.value ?? [])
const refreshReports = () => refresh()
const reportLoadError = computed(() =>
  getReportErrorMessage(error.value, 'Não foi possível carregar o histórico de relatórios.')
)

const recentReportCount = computed(() => {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
  return reportList.value.filter(report => Date.parse(report.created_at) >= cutoff).length
})

const authorCount = computed(() =>
  new Set(reportList.value.map(report => report.autor.trim().toLocaleLowerCase('pt-BR'))).size
)

const filteredReports = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase('pt-BR')
  if (!query) return reportList.value

  return reportList.value.filter(report =>
    [report.autor, report.periodo, report.created_at, report.conteudo]
      .some(value => value.toLocaleLowerCase('pt-BR').includes(query))
  )
})

const openReport = (report: ReportRecord) => {
  selectedReport.value = report
  reportText.value = report.conteudo
  saveError.value = ''
}

const closeReport = () => {
  selectedReport.value = null
}

const saveReportChanges = async () => {
  if (!selectedReport.value) return

  savePending.value = true
  saveError.value = ''

  try {
    const savedReport = await $fetch<ReportRecord>(
      `/api/relatorios/${selectedReport.value.id}`,
      {
        method: 'PUT',
        body: { conteudo: reportText.value }
      }
    )

    selectedReport.value = savedReport
    reports.value = reportList.value.map(report =>
      report.id === savedReport.id ? savedReport : report
    )
  } catch (saveFailure) {
    console.error('Erro ao atualizar relatório:', saveFailure)
    saveError.value = getReportErrorMessage(
      saveFailure,
      'Não foi possível salvar as alterações. Tente novamente.'
    )
  } finally {
    savePending.value = false
  }
}

const downloadReport = () => {
  if (!selectedReport.value) {
    saveError.value = 'Abra um relatório antes de baixar o arquivo.'
    return
  }

  downloadReportFile({
    author: selectedReport.value.autor,
    createdAt: formatDateTime(selectedReport.value.created_at),
    period: selectedReport.value.periodo,
    total: selectedReport.value.total_feedbacks,
    average: selectedReport.value.nota_media,
    read: selectedReport.value.lidos,
    unread: selectedReport.value.nao_lidos,
    content: reportText.value
  })
}

const printReport = () => {
  if (typeof window !== 'undefined') window.print()
}

const formatDateTime = (date: string): string =>
  new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo'
  }).format(new Date(date))
</script>

<template>
  <div class="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
    <section>
      <div>
        <p class="text-sm font-semibold uppercase tracking-[0.16em] text-primary-600 dark:text-primary-400">
          Acompanhamento
        </p>
        <h1 class="mt-2 text-3xl font-bold tracking-tight text-gray-950 dark:text-white sm:text-4xl">
          Histórico de relatórios
        </h1>
        <p class="mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400">
          Consulte os relatórios gerados, confira autoria e período e abra o conteúdo completo.
        </p>
      </div>
    </section>

    <section
      v-if="!error"
      class="grid gap-4 sm:grid-cols-3"
      aria-label="Resumo do histórico de relatórios"
    >
      <UCard class="border-gray-200/80 dark:border-gray-800">
        <p class="text-sm font-medium text-gray-500 dark:text-gray-400">
          Relatórios salvos
        </p>
        <p class="mt-3 text-3xl font-bold tracking-tight text-gray-950 dark:text-white">
          {{ reportList.length.toLocaleString('pt-BR') }}
        </p>
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Total no histórico
        </p>
      </UCard>

      <UCard class="border-gray-200/80 dark:border-gray-800">
        <p class="text-sm font-medium text-gray-500 dark:text-gray-400">
          Últimos 30 dias
        </p>
        <p class="mt-3 text-3xl font-bold tracking-tight text-gray-950 dark:text-white">
          {{ recentReportCount.toLocaleString('pt-BR') }}
        </p>
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Relatórios gerados
        </p>
      </UCard>

      <UCard class="border-gray-200/80 dark:border-gray-800">
        <p class="text-sm font-medium text-gray-500 dark:text-gray-400">
          Autores
        </p>
        <p class="mt-3 text-3xl font-bold tracking-tight text-gray-950 dark:text-white">
          {{ authorCount.toLocaleString('pt-BR') }}
        </p>
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Pessoas identificadas nos registros
        </p>
      </UCard>
    </section>

    <section
      class="space-y-4"
      aria-labelledby="saved-reports-title"
    >
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="saved-reports-title"
            class="text-xl font-semibold text-gray-950 dark:text-white"
          >
            Relatórios salvos
          </h2>
          <p
            v-if="!error"
            class="mt-1 text-sm text-gray-600 dark:text-gray-400"
          >
            {{ filteredReports.length }} de {{ reportList.length }} registro(s)
          </p>
        </div>

        <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <UInput
            v-model="searchQuery"
            type="search"
            icon="i-lucide-search"
            placeholder="Buscar por autor ou período..."
            aria-label="Buscar relatórios"
            class="w-full sm:w-80"
          />
          <UButton
            icon="i-lucide-refresh-cw"
            variant="soft"
            color="neutral"
            :loading="pending"
            @click="refreshReports"
          >
            Atualizar
          </UButton>
        </div>
      </div>

      <UCard
        v-if="error"
        class="border-red-200 bg-red-50 dark:border-red-900/30 dark:bg-red-950/20"
      >
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-sm text-red-800 dark:text-red-300">
            {{ reportLoadError }}
          </p>
          <UButton
            color="error"
            variant="soft"
            icon="i-lucide-refresh-cw"
            @click="refreshReports"
          >
            Tentar novamente
          </UButton>
        </div>
      </UCard>

      <div
        v-else-if="pending"
        class="rounded-xl border border-gray-200 px-4 py-12 text-center text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400"
        role="status"
      >
        Carregando relatórios...
      </div>

      <div
        v-else-if="filteredReports.length === 0"
        class="rounded-xl border border-dashed border-gray-300 px-4 py-12 text-center dark:border-gray-700"
      >
        <UIcon
          name="i-lucide-files"
          class="mx-auto size-10 text-gray-400"
        />
        <h3 class="mt-3 font-semibold text-gray-900 dark:text-white">
          {{ searchQuery ? 'Nenhum relatório encontrado' : 'Ainda não há relatórios salvos' }}
        </h3>
        <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {{ searchQuery ? 'Tente outra busca.' : 'Relatórios gerados aparecerão aqui.' }}
        </p>
      </div>

      <div
        v-else
        class="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800"
      >
        <table class="min-w-full divide-y divide-gray-200 text-left text-sm dark:divide-gray-800">
          <thead class="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th
                scope="col"
                class="whitespace-nowrap px-4 py-3 font-semibold"
              >
                Data e horário
              </th>
              <th
                scope="col"
                class="whitespace-nowrap px-4 py-3 font-semibold"
              >
                Autor
              </th>
              <th
                scope="col"
                class="whitespace-nowrap px-4 py-3 font-semibold"
              >
                Período do relatório
              </th>
              <th
                scope="col"
                class="whitespace-nowrap px-4 py-3 font-semibold"
              >
                Feedbacks
              </th>
              <th
                scope="col"
                class="whitespace-nowrap px-4 py-3 font-semibold"
              >
                Nota média
              </th>
              <th
                scope="col"
                class="px-4 py-3 text-right font-semibold"
              >
                Ação
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 dark:divide-gray-800">
            <tr
              v-for="report in filteredReports"
              :key="report.id"
              class="hover:bg-gray-50 dark:hover:bg-gray-900/50"
            >
              <td class="whitespace-nowrap px-4 py-3">
                <time :datetime="report.created_at">
                  {{ formatDateTime(report.created_at) }}
                </time>
              </td>
              <td class="px-4 py-3 font-medium text-gray-900 dark:text-white">
                {{ report.autor }}
              </td>
              <td class="whitespace-nowrap px-4 py-3">
                {{ report.periodo }}
              </td>
              <td class="px-4 py-3">
                {{ report.total_feedbacks }}
              </td>
              <td class="px-4 py-3">
                {{ report.nota_media }}
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-right">
                <UButton
                  icon="i-lucide-eye"
                  size="sm"
                  variant="soft"
                  color="neutral"
                  @click="openReport(report)"
                >
                  Abrir
                </UButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <Teleport to="body">
      <div
        v-if="selectedReport"
        class="report-modal fixed inset-0 z-[100] overflow-y-auto bg-gray-950/50 p-4 backdrop-blur-sm sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-details-title"
        @keydown.esc="closeReport"
      >
        <div class="mx-auto max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-950">
          <div class="report-toolbar flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-primary-600">
                Relatório salvo
              </p>
              <h2
                id="report-details-title"
                class="text-lg font-semibold text-gray-900 dark:text-white"
              >
                Detalhes do relatório
              </h2>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <UButton
                icon="i-lucide-save"
                color="primary"
                :loading="savePending"
                @click="saveReportChanges"
              >
                Salvar alterações
              </UButton>
              <UButton
                icon="i-lucide-download"
                variant="soft"
                color="neutral"
                @click="downloadReport"
              >
                Baixar arquivo
              </UButton>
              <UButton
                icon="i-lucide-printer"
                variant="soft"
                color="neutral"
                @click="printReport"
              >
                Imprimir / PDF
              </UButton>
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="ghost"
                aria-label="Fechar relatório"
                @click="closeReport"
              />
            </div>
          </div>

          <p
            v-if="saveError"
            class="report-toolbar mx-5 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
            role="alert"
          >
            {{ saveError }}
          </p>

          <article
            id="saved-feedback-report"
            class="report-document min-h-[800px] bg-white p-6 text-gray-900 sm:p-10"
          >
            <header class="border-b-2 border-primary-600 pb-5">
              <p class="text-sm font-semibold uppercase tracking-widest text-primary-700">
                Relatório de acompanhamento
              </p>
              <h1 class="mt-2 text-3xl font-bold">
                Feedbacks dos usuários
              </h1>
              <p class="mt-2 text-sm text-gray-600">
                Período: {{ selectedReport.periodo }}
              </p>
              <p class="mt-1 text-sm text-gray-600">
                Autor: {{ selectedReport.autor }}
              </p>
            </header>

            <section
              class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4"
              aria-label="Resumo do relatório"
            >
              <div class="rounded-lg border border-gray-200 p-4">
                <p class="text-xs font-medium uppercase text-gray-500">
                  Registros
                </p>
                <p class="mt-1 text-2xl font-bold">
                  {{ selectedReport.total_feedbacks }}
                </p>
              </div>
              <div class="rounded-lg border border-gray-200 p-4">
                <p class="text-xs font-medium uppercase text-gray-500">
                  Nota média
                </p>
                <p class="mt-1 text-2xl font-bold">
                  {{ selectedReport.nota_media }}
                </p>
              </div>
              <div class="rounded-lg border border-gray-200 p-4">
                <p class="text-xs font-medium uppercase text-gray-500">
                  Lidos
                </p>
                <p class="mt-1 text-2xl font-bold">
                  {{ selectedReport.lidos }}
                </p>
              </div>
              <div class="rounded-lg border border-gray-200 p-4">
                <p class="text-xs font-medium uppercase text-gray-500">
                  Não lidos
                </p>
                <p class="mt-1 text-2xl font-bold">
                  {{ selectedReport.nao_lidos }}
                </p>
              </div>
            </section>

            <section class="mt-8">
              <label
                for="saved-report-text"
                class="mb-3 block text-lg font-bold"
              >
                Análises e observações
              </label>
              <textarea
                id="saved-report-text"
                v-model="reportText"
                class="min-h-[420px] w-full resize-y rounded-lg border border-gray-300 p-5 text-base leading-7 text-gray-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
              />
            </section>

            <footer class="mt-8 border-t border-gray-200 pt-4 text-xs text-gray-500">
              Gerado em {{ formatDateTime(selectedReport.created_at) }}
              · {{ selectedReport.total_feedbacks }} registro(s)
            </footer>
          </article>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
@media print {
  body * {
    visibility: hidden;
  }

  #saved-feedback-report,
  #saved-feedback-report * {
    visibility: visible;
  }

  #saved-feedback-report {
    position: absolute;
    inset: 0;
    width: 100%;
    min-height: 100%;
    padding: 16mm;
  }

  .report-toolbar {
    display: none;
  }

  #saved-report-text {
    border: 0;
    resize: none;
    padding: 0;
  }
}
</style>
