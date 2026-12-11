<script setup lang="ts">
interface Feedback {
  id: number
  tipo: string
  regiao: string
  unidade: string
  nota: number
  descricao: string
  created_at: string
}

const typeLabels: Record<string, string> = {
  elogio: 'Elogio',
  sugestao: 'Sugestão',
  reclamacao: 'Reclamação',
  informacao: 'Informação'
}

useHead({
  title: 'Visão geral',
  meta: [
    {
      name: 'description',
      content: 'Painel de acompanhamento dos feedbacks registrados no sistema.'
    }
  ]
})

const { data: feedbacks, pending, error, refresh } = useAsyncData<Feedback[]>(
  'dashboard-feedbacks',
  () => $fetch('/api/historico')
)

const feedbackList = computed(() => feedbacks.value ?? [])

const averageRating = computed(() => {
  if (feedbackList.value.length === 0) return '—'

  const average = feedbackList.value.reduce((sum, feedback) => sum + feedback.nota, 0)
    / feedbackList.value.length

  return average.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })
})

const recentFeedbacks = computed(() =>
  [...feedbackList.value]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, 5)
)

const recentFeedbackCount = computed(() => {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
  return feedbackList.value.filter(feedback => Date.parse(feedback.created_at) >= cutoff).length
})

const unitCount = computed(() =>
  new Set(
    feedbackList.value
      .map(feedback => feedback.unidade.trim().toLocaleLowerCase('pt-BR'))
      .filter(Boolean)
  ).size
)

const categoryStats = computed(() => {
  const counts = new Map<string, number>()

  for (const feedback of feedbackList.value) {
    const type = feedback.tipo.trim()
    counts.set(type, (counts.get(type) ?? 0) + 1)
  }

  return [...counts.entries()]
    .map(([type, count]) => ({
      type,
      label: typeLabels[type.toLocaleLowerCase('pt-BR')] ?? type,
      count,
      percentage: feedbackList.value.length > 0
        ? Math.round((count / feedbackList.value.length) * 100)
        : 0
    }))
    .sort((a, b) => b.count - a.count)
})

const formatType = (type: string) =>
  typeLabels[type.trim().toLocaleLowerCase('pt-BR')] ?? type

const formatFeedbackDate = (date: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo'
  }).format(new Date(date))

const refreshFeedbacks = () => refresh()
</script>

<template>
  <div class="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
    <section class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <p class="text-sm font-semibold uppercase tracking-[0.16em] text-primary-600 dark:text-primary-400">
          Painel de acompanhamento
        </p>
        <h1 class="mt-2 text-3xl font-bold tracking-tight text-gray-950 dark:text-white sm:text-4xl">
          Visão geral dos feedbacks
        </h1>
        <p class="mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400">
          Acompanhe as manifestações recebidas e consulte os registros mais recentes.
        </p>
      </div>

      <div class="flex flex-wrap gap-3">
        <UButton
          to="/historico"
          icon="i-lucide-list"
          color="neutral"
          variant="soft"
        >
          Ver histórico
        </UButton>
        <UButton
          icon="i-lucide-refresh-cw"
          :loading="pending"
          @click="refreshFeedbacks"
        >
          Atualizar dados
        </UButton>
      </div>
    </section>

    <div
      v-if="pending && !feedbacks"
      class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Carregando indicadores"
    >
      <USkeleton
        v-for="item in 4"
        :key="item"
        class="h-32 rounded-xl"
      />
    </div>

    <UAlert
      v-else-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      title="Não foi possível carregar os dados"
      description="Tente atualizar o painel novamente."
    >
      <template #actions>
        <UButton
          color="error"
          variant="soft"
          size="sm"
          :loading="pending"
          @click="refreshFeedbacks"
        >
          Tentar novamente
        </UButton>
      </template>
    </UAlert>

    <template v-else>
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
                {{ feedbackList.length.toLocaleString('pt-BR') }}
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

      <section class="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <UCard class="border-gray-200/80 dark:border-gray-800">
          <template #header>
            <div>
              <h2 class="font-semibold text-gray-950 dark:text-white">
                Tipos de manifestação
              </h2>
              <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Distribuição dos feedbacks registrados
              </p>
            </div>
          </template>

          <div
            v-if="categoryStats.length"
            class="space-y-5"
          >
            <div
              v-for="category in categoryStats"
              :key="category.type"
              class="space-y-2"
            >
              <div class="flex items-center justify-between gap-4 text-sm">
                <span class="font-medium text-gray-700 dark:text-gray-300">
                  {{ category.label }}
                </span>
                <span class="text-gray-500 dark:text-gray-400">
                  {{ category.count }} · {{ category.percentage }}%
                </span>
              </div>
              <div class="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  class="h-full rounded-full bg-primary-500 transition-all"
                  :style="{ width: `${category.percentage}%` }"
                />
              </div>
            </div>
          </div>
          <p
            v-else
            class="py-5 text-sm text-gray-500 dark:text-gray-400"
          >
            Ainda não há feedbacks para exibir.
          </p>
        </UCard>

        <UCard class="border-gray-200/80 dark:border-gray-800">
          <template #header>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="font-semibold text-gray-950 dark:text-white">
                  Feedbacks recentes
                </h2>
                <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Os últimos registros recebidos
                </p>
              </div>
              <UButton
                to="/historico"
                color="neutral"
                variant="ghost"
                trailing-icon="i-lucide-arrow-right"
                size="sm"
              >
                Ver todos
              </UButton>
            </div>
          </template>

          <div
            v-if="recentFeedbacks.length"
            class="divide-y divide-gray-100 dark:divide-gray-800"
          >
            <article
              v-for="feedback in recentFeedbacks"
              :key="feedback.id"
              class="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
            >
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <UBadge
                    color="primary"
                    variant="subtle"
                    size="sm"
                  >
                    {{ formatType(feedback.tipo) }}
                  </UBadge>
                  <span class="text-xs text-gray-500 dark:text-gray-400">
                    {{ formatFeedbackDate(feedback.created_at) }}
                  </span>
                </div>
                <p class="mt-2 font-medium text-gray-900 dark:text-gray-100">
                  {{ feedback.unidade }}
                </p>
                <p class="mt-1 line-clamp-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                  {{ feedback.descricao }}
                </p>
              </div>
              <div class="flex shrink-0 items-center gap-1 text-sm font-semibold text-gray-700 dark:text-gray-300">
                <UIcon
                  name="i-lucide-star"
                  class="size-4 text-amber-500"
                />
                {{ feedback.nota }}/10
              </div>
            </article>
          </div>
          <div
            v-else
            class="flex flex-col items-center py-8 text-center"
          >
            <UIcon
              name="i-lucide-inbox"
              class="size-9 text-gray-400"
            />
            <p class="mt-3 text-sm font-medium text-gray-700 dark:text-gray-300">
              Nenhum feedback registrado
            </p>
            <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Os novos registros aparecerão aqui.
            </p>
          </div>
        </UCard>
      </section>
    </template>
  </div>
</template>
