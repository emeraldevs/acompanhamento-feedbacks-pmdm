<script setup>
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
const route = useRoute()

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
          <UButton
            to="/"
            icon="i-lucide-layout-dashboard"
            :color="route.path === '/' ? 'primary' : 'neutral'"
            :variant="route.path === '/' ? 'soft' : 'ghost'"
            :aria-current="route.path === '/' ? 'page' : undefined"
            size="sm"
          >
            Visão geral
          </UButton>
          <UButton
            to="/historico"
            icon="i-lucide-history"
            :color="route.path === '/historico' ? 'primary' : 'neutral'"
            :variant="route.path === '/historico' ? 'soft' : 'ghost'"
            :aria-current="route.path === '/historico' ? 'page' : undefined"
            size="sm"
          >
            Histórico
          </UButton>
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
          Acompanhamento de Feedbacks · Prefeitura de Domingos Martins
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
