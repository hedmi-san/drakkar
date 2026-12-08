import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { CompanyProfile } from '../types';
import { companyService, type CompanyProfileUpdatePayload } from '../services/company.service';

const DEFAULT_PROFILE: CompanyProfile = {
  shortName: 'Mon Entreprise',
  legalName: 'Mon Entreprise',
  factureName: '',
  tagline: '',
  activity: '',
  capital: '',
  address: '',
  phone: '',
  email: '',
  rc: '',
  nif: '',
  art: '',
  nis: '',
  logoDataUrl: null,
  defaultBrand: '',
  showroomPrefixEnabled: false,
};

export const useCompanyStore = defineStore('company', () => {
  const profile = ref<CompanyProfile>({ ...DEFAULT_PROFILE });
  const loading = ref(false);
  const saving = ref(false);
  const loadedPublic = ref(false);
  const loadedFull = ref(false);

  const shortName = computed(() => profile.value.shortName?.trim() || DEFAULT_PROFILE.shortName);
  const displayName = computed(() => shortName.value);
  const legalName = computed(() => profile.value.legalName?.trim() || shortName.value);
  const factureHeaderName = computed(() => profile.value.factureName?.trim() || legalName.value);

  const initials = computed(() => {
    const cleaned = shortName.value.replace(/[^a-zA-Z0-9\u00C0-\u024F\s]/g, ' ').trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return 'ME';
  });

  async function fetchPublicBranding(force = false): Promise<void> {
    if (loadedPublic.value && !force) return;
    try {
      const data = await companyService.getPublicBranding();
      profile.value = {
        ...profile.value,
        shortName: data.shortName || DEFAULT_PROFILE.shortName,
        legalName: data.legalName || data.shortName || DEFAULT_PROFILE.legalName,
        tagline: data.tagline || '',
        logoDataUrl: data.logoDataUrl ?? null,
      };
      loadedPublic.value = true;
    } catch (err) {
      console.error('Failed to fetch public company branding:', err);
    }
  }

  async function fetchCompanyProfile(force = false): Promise<void> {
    if (loadedFull.value && !force) return;
    loading.value = true;
    try {
      const data = await companyService.getCompanyProfile();
      profile.value = {
        ...DEFAULT_PROFILE,
        ...data,
      };
      loadedPublic.value = true;
      loadedFull.value = true;
    } catch (err) {
      console.error('Failed to fetch company profile:', err);
    } finally {
      loading.value = false;
    }
  }

  async function saveCompanyProfile(payload: CompanyProfileUpdatePayload): Promise<CompanyProfile> {
    saving.value = true;
    try {
      const updated = await companyService.updateCompanyProfile(payload);
      profile.value = {
        ...DEFAULT_PROFILE,
        ...updated,
      };
      loadedPublic.value = true;
      loadedFull.value = true;
      return profile.value;
    } finally {
      saving.value = false;
    }
  }

  return {
    profile,
    loading,
    saving,
    loadedPublic,
    loadedFull,
    shortName,
    displayName,
    legalName,
    factureHeaderName,
    initials,
    fetchPublicBranding,
    fetchCompanyProfile,
    saveCompanyProfile,
  };
});
