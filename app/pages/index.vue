<script setup lang="ts">
import { downloadReportFile, getReportErrorMessage } from '../utils/report-file'

interface Feedback {
  id: number
  tipo: string
  regiao: string
  unidade: string
  nota: number
  descricao: string
  created_at: string
}

interface ReportSummary {
  periodo: string
  total_feedbacks: number
  nota_media: string
  lidos: number
  nao_lidos: number
}

interface ReportRecord extends ReportSummary {
  id: number
  autor: string
  created_at: string
  conteudo: string
}

const refreshInterval = 15000
const readFeedbackStorageKey = 'historico-feedbacks-lidos'

definePageMeta({
  layout: 'default'
})

useHead({
  title: 'Painel de Feedbacks',
  meta: [
    {
      name: 'description',
      content: 'Visão geral e histórico dos feedbacks registrados no sistema.'
    }
  ]
})

const searchQuery = ref('')
const lastUpdated = ref<Date | null>(null)
const readFeedbackIds = ref(new Set<number>())
const reportOpen = ref(false)
const reportText = ref('')
const reportAuthor = ref('')
const reportSavePending = ref(false)
const reportActionError = ref('')
const currentReport = ref<ReportRecord | null>(null)
const draftSummary = ref<ReportSummary | null>(null)
const draftCreatedAt = ref<string | null>(null)

const { data: feedbacks, pending, error, refresh } = useAsyncData<Feedback[]>(
  'historico',
  () => $fetch('/api/historico'),
  {
    transform: data => data || []
  }
)

const totalFeedbacks = computed(() => feedbacks.value?.length ?? 0)

const averageRating = computed(() => {
  if (!feedbacks.value?.length) return '—'

  const average = feedbacks.value.reduce((sum, feedback) => sum + feedback.nota, 0)
    / feedbacks.value.length

  return average.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })
})

const recentFeedbackCount = computed(() => {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
  return (feedbacks.value ?? []).filter(feedback => Date.parse(feedback.created_at) >= cutoff).length
})

const unitCount = computed(() =>
  new Set(
    (feedbacks.value ?? [])
      .map(feedback => feedback.unidade.trim().toLocaleLowerCase('pt-BR'))
      .filter(Boolean)
  ).size
)

const refreshFeedbacks = async () => {
  await refresh()
  if (!error.value) lastUpdated.value = new Date()
}

const filteredFeedbacks = computed(() => {
  if (!feedbacks.value) return []
  const query = searchQuery.value.trim().toLocaleLowerCase('pt-BR')
  if (!query) return feedbacks.value

  return feedbacks.value.filter(feedback =>
    Object.values(feedback).some(value =>
      String(value ?? '').toLocaleLowerCase('pt-BR').includes(query)
    )
  )
})

const clearSearch = () => {
  searchQuery.value = ''
}

const regionStats = computed(() => {
  const counts = new Map<string, number>()

  filteredFeedbacks.value.forEach((feedback) => {
    const label = feedback.regiao.trim() || 'Não informado'
    counts.set(label, (counts.get(label) ?? 0) + 1)
  })

  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'))
})

const regionMaxCount = computed(() =>
  Math.max(1, ...regionStats.value.map(region => region.count))
)

const typeStats = computed(() => {
  const counts = new Map<string, number>()
  const typeLabels: Record<string, string> = {
    elogio: 'Elogio',
    informacao: 'Informação',
    reclamacao: 'Reclamação',
    sugestao: 'Sugestão'
  }

  filteredFeedbacks.value.forEach((feedback) => {
    const key = feedback.tipo.trim().toLocaleLowerCase('pt-BR') || 'outro'
    const label = typeLabels[key] ?? (feedback.tipo.trim() || 'Outro')
    counts.set(label, (counts.get(label) ?? 0) + 1)
  })

  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'))
})

const typeMaxCount = computed(() =>
  Math.max(1, ...typeStats.value.map(type => type.count))
)

const reportFeedbacks = computed(() => filteredFeedbacks.value)

const reportAverage = computed(() => {
  if (reportFeedbacks.value.length === 0) return '0,0'

  const average = reportFeedbacks.value.reduce((sum, feedback) => sum + feedback.nota, 0)
    / reportFeedbacks.value.length

  return average.toFixed(1).replace('.', ',')
})

const reportReadCount = computed(() =>
  reportFeedbacks.value.filter(feedback => readFeedbackIds.value.has(feedback.id)).length
)

const reportUnreadCount = computed(() =>
  reportFeedbacks.value.length - reportReadCount.value
)

const reportPeriod = computed(() => {
  if (reportFeedbacks.value.length === 0) return 'Sem registros no período'

  const timestamps = reportFeedbacks.value.map(feedback => new Date(feedback.created_at).getTime())
  const first = new Date(Math.min(...timestamps))
  const last = new Date(Math.max(...timestamps))

  return `${formatShortDate(first)} a ${formatShortDate(last)}`
})

const reportSummary = computed(() => currentReport.value ?? draftSummary.value)
const reportGeneratedAt = computed(() => currentReport.value?.created_at ?? draftCreatedAt.value)

const openReport = () => {
  currentReport.value = null
  reportAuthor.value = ''
  reportActionError.value = ''
  draftCreatedAt.value = new Date().toISOString()
  draftSummary.value = {
    periodo: reportPeriod.value,
    total_feedbacks: reportFeedbacks.value.length,
    nota_media: reportAverage.value,
    lidos: reportReadCount.value,
    nao_lidos: reportUnreadCount.value
  }
  reportText.value = 'Relatório gerado a partir dos feedbacks apresentados no dashboard.\n\n'
    + 'Principais análises:\n'
    + '- \n\n'
    + 'Ações recomendadas:\n'
    + '- '
  reportOpen.value = true
}

const closeReport = () => {
  reportOpen.value = false
}

const downloadReport = () => {
  const summary = reportSummary.value
  const createdAt = reportGeneratedAt.value

  if (!summary || !createdAt) {
    reportActionError.value = 'Não foi possível preparar o arquivo do relatório.'
    return
  }

  downloadReportFile({
    author: currentReport.value?.autor || reportAuthor.value.trim() || 'Não informado',
    createdAt: formatFeedbackDate(createdAt),
    period: summary.periodo,
    total: summary.total_feedbacks,
    average: summary.nota_media,
    read: summary.lidos,
    unread: summary.nao_lidos,
    content: reportText.value
  })
}

const saveReport = async () => {
  if (!draftSummary.value || !reportAuthor.value.trim()) {
    reportActionError.value = 'Informe o nome do autor para salvar o relatório.'
    return
  }

  reportSavePending.value = true
  reportActionError.value = ''

  try {
    const savedReport = await $fetch<ReportRecord>('/api/relatorios', {
      method: 'POST',
      body: {
        ...draftSummary.value,
        autor: reportAuthor.value.trim(),
        conteudo: reportText.value
      }
    })

    currentReport.value = savedReport
    draftSummary.value = null
    reportAuthor.value = savedReport.autor
  } catch (error) {
    console.error('Erro ao salvar relatório:', error)
    reportActionError.value = getReportErrorMessage(
      error,
      'Não foi possível salvar o relatório. Tente novamente.'
    )
  } finally {
    reportSavePending.value = false
  }
}

const saveReportChanges = async () => {
  if (!currentReport.value) return

  reportSavePending.value = true
  reportActionError.value = ''

  try {
    const savedReport = await $fetch<ReportRecord>(
      `/api/relatorios/${currentReport.value.id}`,
      {
        method: 'PUT',
        body: { conteudo: reportText.value }
      }
    )

    currentReport.value = savedReport
  } catch (error) {
    console.error('Erro ao atualizar relatório:', error)
    reportActionError.value = getReportErrorMessage(
      error,
      'Não foi possível salvar as alterações. Tente novamente.'
    )
  } finally {
    reportSavePending.value = false
  }
}

const printReport = () => {
  if (typeof window === 'undefined') return
  window.print()
}

const toggleFeedbackRead = (id: number) => {
  if (readFeedbackIds.value.has(id)) {
    readFeedbackIds.value.delete(id)
  } else {
    readFeedbackIds.value.add(id)
  }

  try {
    localStorage.setItem(readFeedbackStorageKey, JSON.stringify([...readFeedbackIds.value]))
  } catch (storageError) {
    console.error('Erro ao salvar o estado de leitura dos feedbacks:', storageError)
  }
}

let refreshTimer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  try {
    const storedReadFeedbackIds: unknown = JSON.parse(
      localStorage.getItem(readFeedbackStorageKey) ?? '[]'
    )
    if (
      !Array.isArray(storedReadFeedbackIds)
      || storedReadFeedbackIds.some(id => typeof id !== 'number')
    ) {
      throw new Error('Formato inválido para os estados de leitura salvos')
    }
    readFeedbackIds.value = new Set(storedReadFeedbackIds)
  } catch (storageError) {
    console.error('Erro ao carregar o estado de leitura dos feedbacks:', storageError)
  }

  lastUpdated.value = new Date()
  refreshTimer = setInterval(() => {
    if (!pending.value) void refreshFeedbacks()
  }, refreshInterval)
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})

const formatUpdatedAt = (date: Date): string =>
  new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'America/Sao_Paulo'
  }).format(date)

const formatFeedbackDate = (date: string): string =>
  new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo'
  }).format(new Date(date))

const formatShortDate = (date: Date): string =>
  new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeZone: 'America/Sao_Paulo'
  }).format(date)
</script>

<template>
  <div class="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
    <section>
      <p class="text-sm font-semibold uppercase tracking-[0.16em] text-primary-600 dark:text-primary-400">
        Painel de acompanhamento
      </p>
      <h1 class="mt-2 text-3xl font-bold tracking-tight text-gray-950 dark:text-white sm:text-4xl">
        Visão geral dos feedbacks
      </h1>
      <p class="mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400">
        Indicadores e registros em uma única tela para facilitar o acompanhamento.
      </p>
    </section>

    <section
      class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Indicadores dos feedbacks"
    >
      <UCard class="border-gray-200/80 dark:border-gray-800">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-sm font-medium text-gray-500 dark:text-gray-400">
              Total de feedbacks
            </p>
            <p class="mt-3 text-3xl font-bold tracking-tight text-gray-950 dark:text-white">
              {{ totalFeedbacks.toLocaleString('pt-BR') }}
            </p>
            <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Registros disponíveis
            </p>
          </div>
          <span class="rounded-xl bg-primary-50 p-3 text-primary-700 dark:bg-primary-950/50 dark:text-primary-300">
            <UIcon
              name="i-lucide-messages-square"
              class="size-5"
            />
          </span>
        </div>
      </UCard>

      <UCard class="border-gray-200/80 dark:border-gray-800">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-sm font-medium text-gray-500 dark:text-gray-400">
              Nota média
            </p>
            <p class="mt-3 text-3xl font-bold tracking-tight text-gray-950 dark:text-white">
              {{ averageRating }}
              <span class="text-base font-medium text-gray-400">/ 10</span>
            </p>
            <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Avaliação dos usuários
            </p>
          </div>
          <span class="rounded-xl bg-amber-50 p-3 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
            <UIcon
              name="i-lucide-star"
              class="size-5"
            />
          </span>
        </div>
      </UCard>

      <UCard class="border-gray-200/80 dark:border-gray-800">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-sm font-medium text-gray-500 dark:text-gray-400">
              Últimos 30 dias
            </p>
            <p class="mt-3 text-3xl font-bold tracking-tight text-gray-950 dark:text-white">
              {{ recentFeedbackCount.toLocaleString('pt-BR') }}
            </p>
            <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Feedbacks recebidos
            </p>
          </div>
          <span class="rounded-xl bg-sky-50 p-3 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
            <UIcon
              name="i-lucide-calendar-days"
              class="size-5"
            />
          </span>
        </div>
      </UCard>

      <UCard class="border-gray-200/80 dark:border-gray-800">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-sm font-medium text-gray-500 dark:text-gray-400">
              Unidades participantes
            </p>
            <p class="mt-3 text-3xl font-bold tracking-tight text-gray-950 dark:text-white">
              {{ unitCount.toLocaleString('pt-BR') }}
            </p>
            <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Com registros no sistema
            </p>
          </div>
          <span class="rounded-xl bg-violet-50 p-3 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
            <UIcon
              name="i-lucide-building-2"
              class="size-5"
            />
          </span>
        </div>
      </UCard>
    </section>

    <section
      class="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,.6fr)]"
      aria-label="Gráficos rápidos dos feedbacks"
    >
      <UCard class="border-gray-200/80 dark:border-gray-800">
        <template #header>
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-sm font-semibold text-gray-950 dark:text-white">
                Feedbacks por região
              </p>
              <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Quantidade registrada em cada região
              </p>
            </div>
            <span class="rounded-lg bg-primary-50 p-2 text-primary-700 dark:bg-primary-950/50 dark:text-primary-300">
              <UIcon
                name="i-lucide-map"
                class="size-4"
              />
            </span>
          </div>
        </template>

        <div
          v-if="regionStats.length"
          class="space-y-4"
        >
          <div
            v-for="region in regionStats"
            :key="region.name"
            class="grid grid-cols-[minmax(90px,120px)_minmax(100px,1fr)_44px] items-center gap-3"
          >
            <p
              class="truncate text-sm font-medium text-gray-700 dark:text-gray-300"
              :title="region.name"
            >
              {{ region.name }}
            </p>
            <div
              class="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
              :aria-label="`${region.name}: ${region.count} feedbacks`"
            >
              <div
                class="h-full rounded-full bg-primary-500 transition-[width] duration-500"
                :style="{ width: `${Math.max(4, (region.count / regionMaxCount) * 100)}%` }"
              />
            </div>
            <p class="text-right text-sm font-bold tabular-nums text-gray-950 dark:text-white">
              {{ region.count }}
            </p>
          </div>
        </div>

        <p
          v-else
          class="py-6 text-center text-sm text-gray-500 dark:text-gray-400"
        >
          Nenhum registro para exibir
        </p>
      </UCard>

      <UCard class="border-gray-200/80 dark:border-gray-800">
        <template #header>
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-sm font-semibold text-gray-950 dark:text-white">
                Por tipo
              </p>
              <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Distribuição dos registros
              </p>
            </div>
            <span class="rounded-lg bg-violet-50 p-2 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
              <UIcon
                name="i-lucide-chart-pie"
                class="size-4"
              />
            </span>
          </div>
        </template>

        <div
          v-if="typeStats.length"
          class="space-y-3"
        >
          <div
            v-for="(type, index) in typeStats"
            :key="type.name"
            class="space-y-1.5"
          >
            <div class="flex items-center justify-between gap-3 text-sm">
              <span class="truncate font-medium text-gray-700 dark:text-gray-300">
                {{ type.name }}
              </span>
              <span class="font-bold tabular-nums text-gray-950 dark:text-white">
                {{ type.count }}
              </span>
            </div>
            <div
              class="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
              :aria-label="`${type.name}: ${type.count} feedbacks`"
            >
              <div
                class="h-full rounded-full transition-[width] duration-500"
                :class="[
                  index % 4 === 0 ? 'bg-violet-500'
                  : index % 4 === 1 ? 'bg-sky-500'
                    : index % 4 === 2 ? 'bg-amber-500'
                      : 'bg-emerald-500'
                ]"
                :style="{ width: `${Math.max(4, (type.count / typeMaxCount) * 100)}%` }"
              />
            </div>
          </div>
        </div>

        <p
          v-else
          class="py-6 text-center text-sm text-gray-500 dark:text-gray-400"
        >
          Nenhum registro para exibir
        </p>
      </UCard>
    </section>

    <section class="space-y-8">
      <!-- Search and Stats Bar -->
      <div class="space-y-4">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <!-- Search Input -->
          <div class="w-full sm:flex-1">
            <UInput
              v-model="searchQuery"
              type="search"
              placeholder="Pesquisar em todas as colunas..."
              icon="i-lucide-search"
              size="lg"
              :ui="{ root: 'rounded-xl' }"
            />
          </div>

          <!-- Refresh Button -->
          <div class="flex gap-2">
            <UButton
              icon="i-lucide-refresh-cw"
              :loading="pending"
              variant="soft"
              color="neutral"
              aria-label="Atualizar lista de feedbacks"
              @click="refreshFeedbacks"
            >
              Atualizar
            </UButton>

            <UButton
              icon="i-lucide-file-plus-2"
              color="primary"
              aria-label="Gerar relatório dos feedbacks"
              :disabled="pending || reportFeedbacks.length === 0"
              @click="openReport"
            >
              Gerar relatório
            </UButton>
          </div>
        </div>

        <p
          class="text-xs text-gray-500 dark:text-gray-400"
          role="status"
        >
          Atualização automática a cada 15 segundos
          <span v-if="lastUpdated"> · Última atualização: {{ formatUpdatedAt(lastUpdated) }}</span>
        </p>

        <!-- Stats -->
        <div
          v-if="feedbacks && feedbacks.length > 0"
          class="flex items-center gap-4 rounded-lg border border-gray-200 bg-gray-50/50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900/50"
          role="status"
          aria-label="Contador de feedbacks"
        >
          <div class="flex items-center gap-2">
            <UIcon
              name="i-lucide-file-text"
              class="h-5 w-5 text-green-600 dark:text-green-500"
              aria-hidden="true"
            />
            <span class="text-sm font-medium text-gray-600 dark:text-gray-400">
              {{ filteredFeedbacks.length }} de {{ feedbacks.length }}
              <span class="text-gray-500 dark:text-gray-500">
                {{ feedbacks.length === 1 ? 'registro' : 'registros' }}
              </span>
            </span>
          </div>

          <div
            v-if="searchQuery"
            class="ml-auto"
          >
            <UButton
              icon="i-lucide-x"
              size="xs"
              color="neutral"
              variant="ghost"
              aria-label="Limpar filtro de pesquisa"
              @click="clearSearch"
            >
              Limpar
            </UButton>
          </div>
        </div>
      </div>

      <!-- Loading State - Skeleton -->
      <div
        v-if="pending && !feedbacks"
        class="space-y-4"
      >
        <div
          v-for="i in 3"
          :key="`skeleton-${i}`"
          class="space-y-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950"
        >
          <USkeleton
            class="h-4 w-3/4 rounded"
          />
          <USkeleton
            class="h-3 w-full rounded"
          />
          <USkeleton
            class="h-3 w-5/6 rounded"
          />
          <USkeleton
            class="h-2 w-1/3 rounded"
          />
        </div>
      </div>

      <!-- Error State -->
      <UCard
        v-else-if="error"
        class="border-red-200 bg-red-50 dark:border-red-900/30 dark:bg-red-950/20"
      >
        <template #header>
          <div class="flex items-center gap-3">
            <UIcon
              name="i-lucide-alert-circle"
              class="h-5 w-5 text-red-600 dark:text-red-500"
            />
            <h3 class="font-semibold text-red-900 dark:text-red-200">
              Erro ao carregar feedbacks
            </h3>
          </div>
        </template>

        <p class="text-sm text-red-800 dark:text-red-300">
          {{ error.message || 'Ocorreu um erro ao buscar o histórico. Tente novamente.' }}
        </p>

        <template #footer>
          <UButton
            color="error"
            variant="soft"
            icon="i-lucide-refresh-cw"
            @click="refreshFeedbacks"
          >
            Tentar novamente
          </UButton>
        </template>
      </UCard>

      <!-- Empty State -->
      <div
        v-else-if="!pending && filteredFeedbacks.length === 0"
        class="flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-gray-200 py-12 dark:border-gray-800"
      >
        <UIcon
          name="i-lucide-inbox"
          class="h-12 w-12 text-gray-300 dark:text-gray-700"
        />
        <div class="text-center">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
            {{ searchQuery ? 'Nenhum feedback encontrado' : 'Nenhum feedback registrado' }}
          </h3>
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {{
              searchQuery
                ? 'Tente ajustar sua busca'
                : 'Os feedbacks registrados aparecerão aqui'
            }}
          </p>
        </div>

        <UButton
          v-if="searchQuery"
          color="neutral"
          variant="soft"
          icon="i-lucide-x"
          @click="clearSearch"
        >
          Limpar filtro
        </UButton>
      </div>

      <!-- Feedbacks Table -->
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
                ID
              </th>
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
                Tipo
              </th>
              <th
                scope="col"
                class="whitespace-nowrap px-4 py-3 font-semibold"
              >
                Região
              </th>
              <th
                scope="col"
                class="whitespace-nowrap px-4 py-3 font-semibold"
              >
                Unidade
              </th>
              <th
                scope="col"
                class="whitespace-nowrap px-4 py-3 font-semibold"
              >
                Nota
              </th>
              <th
                scope="col"
                class="min-w-72 px-4 py-3 font-semibold"
              >
                Descrição
              </th>
              <th
                scope="col"
                class="whitespace-nowrap px-4 py-3 text-center font-semibold"
              >
                Lida
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 dark:divide-gray-800">
            <tr
              v-for="feedback in filteredFeedbacks"
              :key="feedback.id"
              class="align-top hover:bg-gray-50 dark:hover:bg-gray-900/50"
            >
              <td class="whitespace-nowrap px-4 py-3">
                {{ feedback.id }}
              </td>
              <td class="whitespace-nowrap px-4 py-3">
                <time :datetime="feedback.created_at">
                  {{ formatFeedbackDate(feedback.created_at) }}
                </time>
              </td>
              <td class="whitespace-nowrap px-4 py-3">
                {{ feedback.tipo }}
              </td>
              <td class="whitespace-nowrap px-4 py-3">
                {{ feedback.regiao }}
              </td>
              <td class="min-w-64 px-4 py-3">
                {{ feedback.unidade }}
              </td>
              <td class="whitespace-nowrap px-4 py-3">
                {{ feedback.nota }}
              </td>
              <td class="min-w-72 whitespace-pre-wrap px-4 py-3">
                {{ feedback.descricao }}
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-center">
                <label class="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500 dark:border-gray-600"
                    :checked="readFeedbackIds.has(feedback.id)"
                    :aria-label="`${readFeedbackIds.has(feedback.id) ? 'Marcar como não lido' : 'Marcar como lido'}: feedback ${feedback.id}`"
                    @change="toggleFeedbackRead(feedback.id)"
                  >
                  <span class="sr-only">
                    {{ readFeedbackIds.has(feedback.id) ? 'Lida' : 'Não lida' }}
                  </span>
                </label>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <Teleport to="body">
      <div
        v-if="reportOpen"
        class="report-modal fixed inset-0 z-[100] overflow-y-auto bg-gray-950/50 p-4 backdrop-blur-sm sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        @keydown.esc="closeReport"
      >
        <div class="mx-auto max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-950">
          <div class="report-toolbar flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-primary-600">
                {{ currentReport ? 'Relatório salvo' : 'Novo relatório' }}
              </p>
              <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
                {{ currentReport ? 'Visualizar relatório' : 'Gerar relatório' }}
              </h2>
            </div>

            <div class="flex items-center gap-2">
              <UButton
                v-if="currentReport"
                icon="i-lucide-save"
                color="primary"
                :loading="reportSavePending"
                @click="saveReportChanges"
              >
                Salvar alterações
              </UButton>
              <UButton
                v-else
                icon="i-lucide-save"
                color="primary"
                :loading="reportSavePending"
                @click="saveReport"
              >
                Gerar e salvar
              </UButton>
              <UButton
                icon="i-lucide-download"
                variant="soft"
                color="neutral"
                :disabled="!reportSummary"
                @click="downloadReport"
              >
                Baixar arquivo
              </UButton>
              <UButton
                icon="i-lucide-printer"
                variant="soft"
                color="neutral"
                :disabled="!reportSummary"
                @click="printReport"
              >
                Imprimir
              </UButton>
              <UButton
                icon="i-lucide-file-down"
                color="primary"
                :disabled="!currentReport"
                @click="printReport"
              >
                Salvar como PDF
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

          <div
            v-if="!currentReport"
            class="report-toolbar border-b border-gray-200 px-5 py-4 dark:border-gray-800"
          >
            <label
              for="report-author"
              class="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Nome do autor
            </label>
            <UInput
              id="report-author"
              v-model="reportAuthor"
              maxlength="120"
              placeholder="Digite seu nome"
              class="max-w-md"
            />
            <p class="mt-2 text-xs text-gray-500 dark:text-gray-400">
              O relatório será salvo no histórico após informar o autor e selecionar “Gerar e salvar”.
            </p>
          </div>

          <p
            v-if="reportActionError"
            class="report-toolbar mx-5 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
            role="alert"
          >
            {{ reportActionError }}
          </p>

          <article
            id="feedback-report"
            class="report-document min-h-[800px] bg-white p-6 text-gray-900 sm:p-10"
          >
            <header class="border-b-2 border-primary-600 pb-5">
              <p class="text-sm font-semibold uppercase tracking-widest text-primary-700">
                Relatório de acompanhamento
              </p>
              <h1
                id="report-title"
                class="mt-2 text-3xl font-bold"
              >
                Feedbacks dos usuários
              </h1>
              <p class="mt-2 text-sm text-gray-600">
                Período: {{ reportSummary?.periodo }}
              </p>
              <p class="mt-1 text-sm text-gray-600">
                Autor: {{ currentReport?.autor || reportAuthor || 'Não informado' }}
              </p>
            </header>

            <section
              class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4"
              aria-label="Dados do dashboard"
            >
              <div class="rounded-lg border border-gray-200 p-4">
                <p class="text-xs font-medium uppercase text-gray-500">
                  Registros
                </p>
                <p class="mt-1 text-2xl font-bold">
                  {{ reportSummary?.total_feedbacks ?? 0 }}
                </p>
              </div>
              <div class="rounded-lg border border-gray-200 p-4">
                <p class="text-xs font-medium uppercase text-gray-500">
                  Nota média
                </p>
                <p class="mt-1 text-2xl font-bold">
                  {{ reportSummary?.nota_media ?? '0,0' }}
                </p>
              </div>
              <div class="rounded-lg border border-gray-200 p-4">
                <p class="text-xs font-medium uppercase text-gray-500">
                  Lidos
                </p>
                <p class="mt-1 text-2xl font-bold">
                  {{ reportSummary?.lidos ?? 0 }}
                </p>
              </div>
              <div class="rounded-lg border border-gray-200 p-4">
                <p class="text-xs font-medium uppercase text-gray-500">
                  Não lidos
                </p>
                <p class="mt-1 text-2xl font-bold">
                  {{ reportSummary?.nao_lidos ?? 0 }}
                </p>
              </div>
            </section>

            <section class="mt-8">
              <label
                for="report-text"
                class="mb-3 block text-lg font-bold"
              >
                Análises e observações
              </label>
              <textarea
                id="report-text"
                v-model="reportText"
                class="min-h-[420px] w-full resize-y rounded-lg border border-gray-300 p-5 text-base leading-7 text-gray-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                placeholder="Digite aqui o conteúdo do relatório..."
              />
            </section>

            <footer class="mt-8 border-t border-gray-200 pt-4 text-xs text-gray-500">
              Relatório gerado em
              <time
                v-if="reportGeneratedAt"
                :datetime="reportGeneratedAt"
              >
                {{ formatFeedbackDate(reportGeneratedAt) }}
              </time>
              · {{ reportSummary?.total_feedbacks ?? 0 }} registro(s)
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

  #feedback-report,
  #feedback-report * {
    visibility: visible;
  }

  #feedback-report {
    position: absolute;
    inset: 0;
    width: 100%;
    min-height: 100%;
    padding: 16mm;
  }

  .report-toolbar {
    display: none;
  }

  #report-text {
    border: 0;
    resize: none;
    padding: 0;
  }
}
</style>
