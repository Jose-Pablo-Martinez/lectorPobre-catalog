<template>
  <div>
    <NuxtLoadingIndicator
      color="var(--color-brand-primario, #e4007c)"
      :height="3"
      :throttle="150"
    />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
