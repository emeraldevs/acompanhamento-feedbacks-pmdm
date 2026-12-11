<script setup>
const route = useRoute()
const navigationItems = [
  {
    to: '/',
    label: 'Visão geral',
    icon: 'i-lucide-layout-dashboard'
  },
  {
    to: '/relatorios',
    label: 'Histórico de relatórios',
    icon: 'i-lucide-files'
  }
]

useHead({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' }
  ],
  htmlAttrs: {
    lang: 'pt-BR'
  }
})

const title = 'Acompanhamento de Feedbacks | Secretaria de Saúde'
const description = 'Painel para acompanhamento e análise dos feedbacks registrados no sistema.'

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  twitterCard: 'summary_large_image'
})
</script>

<template>
  <UApp>
    <UHeader>
      <template #left>
        <NuxtLink
          to="/"
          aria-label="Acompanhamento de Feedbacks — Secretaria de Saúde"
        >
          <img
            src="/LOGO%20SEC.%20SAUDE.png"
            alt="Prefeitura de Domingos Martins — Secretaria de Saúde"
            class="h-auto w-[min(220px,58vw)]"
            fetchpriority="high"
          >
        </NuxtLink>
      </template>

      <template #right>
        <nav
          class="flex items-center gap-1"
          aria-label="Navegação principal"
        >
          <NuxtLink
            v-for="item in navigationItems"
            :key="item.to"
            :to="item.to"
            :aria-current="route.path === item.to ? 'page' : undefined"
            class="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium transition-colors sm:px-3"
            :class="route.path === item.to
              ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300'
              : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'"
          >
            <UIcon
              :name="item.icon"
              class="size-4 shrink-0"
              aria-hidden="true"
            />
            <span class="sr-only sm:not-sr-only">
              {{ item.label }}
            </span>
          </NuxtLink>
        </nav>
        <UColorModeButton />
      </template>
    </UHeader>

    <UMain>
      <NuxtPage />
    </UMain>

    <USeparator icon="i-lucide-messages-square" />

    <UFooter>
      <template #left>
        <p class="text-sm text-muted">
          Criado pela Gerência de CPD da Secretaria de Saúde
        </p>
      </template>

      <template #right>
        <p class="text-sm text-muted">
          © {{ new Date().getFullYear() }}
        </p>
      </template>
    </UFooter>
  </UApp>
</template>
