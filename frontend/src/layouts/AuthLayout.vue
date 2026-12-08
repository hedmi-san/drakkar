<script setup lang="ts">
import { onMounted } from 'vue';
import { useCompanyStore } from '../stores/company.store';

const companyStore = useCompanyStore();
const currentYear = new Date().getFullYear();

onMounted(() => {
  companyStore.fetchPublicBranding();
});
</script>

<template>
  <div class="auth-layout">
    <div class="auth-box">
      <div class="brand-header">
        <div class="brand-logo">
          <img
            v-if="companyStore.profile.logoDataUrl"
            class="logo-mark"
            :src="companyStore.profile.logoDataUrl"
            :alt="companyStore.shortName"
          />
          <span v-else class="logo-initials-badge">{{ companyStore.initials }}</span>
          <span class="logo-text">{{ companyStore.shortName }}</span>
        </div>
        <p v-if="companyStore.profile.tagline" class="brand-tagline">
          {{ companyStore.profile.tagline }}
        </p>
      </div>
      <div class="auth-card">
        <router-view />
      </div>
      <div class="auth-footer">
        <span>© {{ currentYear }} {{ companyStore.legalName }}. Tous droits réservés.</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fafafa;
  padding: 24px;
}

.auth-box {
  width: 100%;
  max-width: 440px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.brand-header {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-mark {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  object-fit: contain;
}

.logo-initials-badge {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  background-color: var(--color-primary);
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.logo-text {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--color-primary);
}

.brand-tagline {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.auth-card {
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 32px 28px;
  box-shadow: var(--shadow-md);
}

.auth-footer {
  text-align: center;
  font-size: 12px;
  color: var(--color-text-secondary);
}
</style>
