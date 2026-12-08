<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useCompanyStore } from '../../stores/company.store';
import { useWarehouseStore } from '../../stores/warehouse.store';
import type { CompanyProfileUpdatePayload } from '../../services/company.service';
import AppButton from '../../components/common/AppButton.vue';
import AppInput from '../../components/common/AppInput.vue';
import AppSkeleton from '../../components/common/AppSkeleton.vue';

const MAX_LOGO_BYTES = 512 * 1024;
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

const companyStore = useCompanyStore();
const warehouseStore = useWarehouseStore();

const form = ref<CompanyProfileUpdatePayload>({
  shortName: '',
  legalName: '',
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
});

const fileInputRef = ref<HTMLInputElement | null>(null);
const loadingPage = ref(true);
const errorMsg = ref('');
const logoError = ref('');
const successMsg = ref('');

const activeWarehouseCount = computed(() => warehouseStore.activeWarehouses.length);
const hasMultipleWarehouses = computed(() => activeWarehouseCount.value > 1);
const sampleWarehouse = computed(() => warehouseStore.activeWarehouses[0] || warehouseStore.warehouses[0] || null);

const previewShortName = computed(() => form.value.shortName.trim() || 'Mon Entreprise');
const previewLegalName = computed(() => form.value.legalName.trim() || previewShortName.value);
const previewFactureName = computed(() => form.value.factureName.trim() || previewLegalName.value);

const previewInitials = computed(() => {
  const cleaned = previewShortName.value.replace(/[^a-zA-Z0-9\u00C0-\u024F\s]/g, ' ').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return 'ME';
});

const previewBonSubheading = computed(() => {
  if (form.value.showroomPrefixEnabled && hasMultipleWarehouses.value) {
    const whName = (sampleWarehouse.value?.name || 'DÉPÔT PRINCIPAL').toUpperCase();
    return whName.includes('SHOWROOM') ? whName : `SHOWROOM ${whName}`;
  }
  return form.value.address.trim();
});

const previewBonPhone = computed(() => {
  if (form.value.showroomPrefixEnabled && hasMultipleWarehouses.value) {
    const whPhone = (sampleWarehouse.value?.phone || sampleWarehouse.value?.contactNumber || '').trim();
    if (whPhone) return whPhone;
  }
  return form.value.phone.trim();
});

const previewFiscalItems = computed(() => {
  const items: { label: string; value: string }[] = [];
  if (form.value.rc.trim()) items.push({ label: 'RC', value: form.value.rc.trim() });
  if (form.value.art.trim()) items.push({ label: 'Art', value: form.value.art.trim() });
  if (form.value.nif.trim()) items.push({ label: 'IF', value: form.value.nif.trim() });
  if (form.value.nis.trim()) items.push({ label: 'NIS', value: form.value.nis.trim() });
  return items;
});

function syncFormFromStore() {
  const p = companyStore.profile;
  form.value = {
    shortName: p.shortName || '',
    legalName: p.legalName || '',
    factureName: p.factureName || '',
    tagline: p.tagline || '',
    activity: p.activity || '',
    capital: p.capital || '',
    address: p.address || '',
    phone: p.phone || '',
    email: p.email || '',
    rc: p.rc || '',
    nif: p.nif || '',
    art: p.art || '',
    nis: p.nis || '',
    logoDataUrl: p.logoDataUrl ?? null,
    defaultBrand: p.defaultBrand || '',
    showroomPrefixEnabled: Boolean(p.showroomPrefixEnabled),
  };
}

onMounted(async () => {
  loadingPage.value = true;
  try {
    await Promise.all([
      companyStore.fetchCompanyProfile(true),
      warehouseStore.warehouses.length === 0 ? warehouseStore.fetchWarehouses() : Promise.resolve(),
    ]);
    syncFormFromStore();
  } finally {
    loadingPage.value = false;
  }
});

function triggerLogoPicker() {
  logoError.value = '';
  fileInputRef.value?.click();
}

function handleLogoChange(event: Event) {
  logoError.value = '';
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    logoError.value = 'Format non supporté. Utilisez PNG, JPG, WebP ou SVG.';
    input.value = '';
    return;
  }

  if (file.size > MAX_LOGO_BYTES) {
    logoError.value = 'Le fichier dépasse la limite de 512 Ko.';
    input.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      form.value.logoDataUrl = reader.result;
    }
  };
  reader.onerror = () => {
    logoError.value = 'Impossible de lire le fichier sélectionné.';
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function removeLogo() {
  logoError.value = '';
  form.value.logoDataUrl = null;
}

async function handleSubmit() {
  errorMsg.value = '';
  successMsg.value = '';

  if (!form.value.shortName.trim()) {
    errorMsg.value = 'Le nom court (Application) est requis.';
    return;
  }
  if (!form.value.legalName.trim()) {
    errorMsg.value = 'La raison sociale est requise.';
    return;
  }

  try {
    await companyStore.saveCompanyProfile({ ...form.value });
    syncFormFromStore();
    successMsg.value = 'Profil entreprise enregistré. Toutes les interfaces et documents utilisent désormais ces informations.';
    setTimeout(() => {
      successMsg.value = '';
    }, 5000);
  } catch (err: any) {
    errorMsg.value = err?.response?.data?.message || err?.message || 'Erreur lors de la sauvegarde du profil.';
  }
}
</script>

<template>
  <div class="company-settings-view">
    <div class="page-header">
      <div>
        <h1 class="page-title">Paramètres Entreprise</h1>
        <p class="text-muted">
          Configurez l'identité de votre société pour personnaliser l'application et l'ensemble des documents générés.
        </p>
      </div>
      <div class="header-actions">
        <AppButton
          variant="primary"
          :loading="companyStore.saving"
          :disabled="loadingPage"
          @click="handleSubmit"
        >
          Enregistrer les modifications
        </AppButton>
      </div>
    </div>

    <div v-if="errorMsg" class="alert-banner alert-danger">
      {{ errorMsg }}
    </div>
    <div v-if="successMsg" class="alert-banner alert-success">
      {{ successMsg }}
    </div>

    <div v-if="loadingPage" class="card">
      <AppSkeleton height="44px" :count="7" />
    </div>

    <div v-else class="settings-grid">
      <!-- Left Column: Configuration Form -->
      <form class="settings-form-col" @submit.prevent="handleSubmit">
        <!-- Section 1: Identity & App Branding -->
        <section class="card settings-card">
          <div class="section-header">
            <h2 class="section-title">Identité &amp; Application</h2>
            <p class="text-caption">Utilisé dans la barre de navigation, l'écran de connexion, l'onglet du navigateur et les en-têtes.</p>
          </div>

          <!-- Logo Upload Row -->
          <div class="logo-uploader">
            <div class="logo-preview-box">
              <img
                v-if="form.logoDataUrl"
                :src="form.logoDataUrl"
                alt="Logo entreprise"
                class="logo-preview-img"
              />
              <span v-else class="initials-badge lg">{{ previewInitials }}</span>
            </div>
            <div class="logo-controls">
              <div class="logo-label">Logo de l'application (optionnel)</div>
              <p class="text-caption">
                PNG, JPG, WebP ou SVG — max 512 Ko. Affiché uniquement dans l'interface (les documents imprimés restent en texte pur).
              </p>
              <div class="logo-actions">
                <input
                  ref="fileInputRef"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  class="sr-only"
                  @change="handleLogoChange"
                />
                <AppButton type="button" variant="secondary" size="sm" @click="triggerLogoPicker">
                  {{ form.logoDataUrl ? 'Changer le logo' : 'Importer un logo' }}
                </AppButton>
                <AppButton
                  v-if="form.logoDataUrl"
                  type="button"
                  variant="ghost"
                  size="sm"
                  @click="removeLogo"
                >
                  Supprimer
                </AppButton>
              </div>
              <span v-if="logoError" class="inline-error">{{ logoError }}</span>
            </div>
          </div>

          <div class="form-grid-2">
            <AppInput
              v-model="form.shortName"
              label="Nom court (Application)"
              placeholder="Ex: ATLAS DISTRIBUTION"
              hint="Affiché dans le menu, la page de connexion et le titre de l'onglet."
              required
            />
            <AppInput
              v-model="form.legalName"
              label="Raison sociale (Documents)"
              placeholder="Ex: SARL ATLAS DISTRIBUTION IMP-EXP"
              hint="En-tête principal des bons, catalogues, devis et rapports."
              required
            />
          </div>

          <AppInput
            v-model="form.factureName"
            label="Intitulé Facture Fiscale (optionnel)"
            placeholder="Laisser vide pour utiliser la raison sociale"
            hint="Si renseigné, remplace la raison sociale uniquement sur les Factures Fiscales."
          />

          <div class="form-grid-2">
            <AppInput
              v-model="form.activity"
              label="Activité (Sous-titre documents)"
              placeholder="Ex: COMMERCE DE GROS & DISTRIBUTION"
            />
            <AppInput
              v-model="form.tagline"
              label="Slogan page de connexion"
              placeholder="Ex: Gestion Commerciale Multi-Entrepôts"
            />
          </div>
        </section>

        <!-- Section 2: Headquarters & Contact -->
        <section class="card settings-card">
          <div class="section-header">
            <h2 class="section-title">Siège Social &amp; Coordonnées</h2>
            <p class="text-caption">Toujours utilisé sur les Factures Fiscales, et par défaut sur les Bons de Caisse.</p>
          </div>

          <AppInput
            v-model="form.address"
            label="Adresse du siège social"
            placeholder="Ex: Zone Industrielle, Lot 14, Alger"
          />

          <div class="form-grid-2">
            <AppInput
              v-model="form.phone"
              label="Téléphone(s)"
              placeholder="Ex: 05.50.00.00.00 --- 07.70.00.00.00"
            />
            <AppInput
              v-model="form.email"
              label="E-mail"
              type="email"
              placeholder="Ex: contact@entreprise.dz"
            />
          </div>

          <AppInput
            v-model="form.capital"
            label="Capital social (optionnel)"
            placeholder="Ex: 10 000 000.00 DA"
            hint="Affiché sur l'en-tête de la Facture Fiscale (« AU CAPITAL DE: ... ») si renseigné."
          />
        </section>

        <!-- Section 3: Fiscal Identifiers -->
        <section class="card settings-card">
          <div class="section-header">
            <h2 class="section-title">Identifiants Fiscaux</h2>
            <p class="text-caption">Imprimés dans le pied légal des Factures Fiscales (jamais exposés avant connexion).</p>
          </div>

          <div class="form-grid-2">
            <AppInput
              v-model="form.rc"
              label="Registre de Commerce (RC)"
              placeholder="Ex: 16/00-0123456B24"
            />
            <AppInput
              v-model="form.nif"
              label="Identifiant Fiscal (NIF / IF)"
              placeholder="Ex: 002416012345678"
            />
          </div>

          <div class="form-grid-2">
            <AppInput
              v-model="form.art"
              label="Article d'Imposition (ART)"
              placeholder="Ex: 16012345678"
            />
            <AppInput
              v-model="form.nis"
              label="Numéro d'Identification Statistique (NIS)"
              placeholder="Ex: 002416010012345"
            />
          </div>
        </section>

        <!-- Section 4: Operational Preferences -->
        <section class="card settings-card">
          <div class="section-header">
            <h2 class="section-title">Préférences Opérationnelles</h2>
          </div>

          <AppInput
            v-model="form.defaultBrand"
            label="Marque produit par défaut (optionnel)"
            placeholder="Laisser vide si aucun pré-remplissage souhaité"
            hint="Pré-remplit le champ Marque lors de la création ou l'import Excel d'un produit sans marque."
          />

          <div class="toggle-box">
            <label class="toggle-row">
              <input
                v-model="form.showroomPrefixEnabled"
                type="checkbox"
                class="toggle-checkbox"
              />
              <div class="toggle-copy">
                <span class="toggle-title">Préfixer automatiquement « SHOWROOM » par dépôt sur les Bons de Caisse</span>
                <span class="text-caption">
                  Actif uniquement lorsque plusieurs entrepôts actifs existent ({{ activeWarehouseCount }} actuellement).
                  En mode multi-entrepôts activé, le Bon de Caisse affiche « SHOWROOM &lt;Dépôt&gt; » et le téléphone du dépôt.
                  La Facture Fiscale utilise toujours l'adresse et le téléphone du siège social.
                </span>
              </div>
            </label>
          </div>

          <div class="form-footer-actions">
            <AppButton
              type="submit"
              variant="primary"
              :loading="companyStore.saving"
            >
              Enregistrer le profil entreprise
            </AppButton>
          </div>
        </section>
      </form>

      <!-- Right Column: Live Previews -->
      <aside class="previews-col">
        <div class="card preview-panel">
          <h3 class="preview-panel-title">Aperçu en direct</h3>

          <!-- Preview 1: App Header -->
          <div class="preview-block">
            <div class="preview-label">Barre d'application &amp; Connexion</div>
            <div class="app-bar-preview">
              <img
                v-if="form.logoDataUrl"
                :src="form.logoDataUrl"
                alt="Logo"
                class="preview-bar-logo"
              />
              <span v-else class="initials-badge sm">{{ previewInitials }}</span>
              <span class="preview-bar-title">{{ previewShortName }}</span>
            </div>
            <div v-if="form.tagline.trim()" class="preview-tagline">{{ form.tagline.trim() }}</div>
            <div class="preview-tab-title">Onglet : Tableau de bord | {{ previewShortName }}</div>
          </div>

          <!-- Preview 2: Facture Fiscale Header -->
          <div class="preview-block">
            <div class="preview-label">En-tête Facture Fiscale (Siège uniquement)</div>
            <div class="doc-mini-sheet">
              <div class="doc-mini-title">{{ previewFactureName }}</div>
              <div v-if="form.activity.trim()" class="doc-mini-sub">{{ form.activity.trim() }}</div>
              <div v-if="form.capital.trim()" class="doc-mini-meta">AU CAPITAL DE: {{ form.capital.trim() }}</div>
              <div v-if="form.address.trim()" class="doc-mini-meta">{{ form.address.trim() }}</div>
              <div v-if="form.phone.trim() || form.email.trim()" class="doc-mini-meta">
                <span v-if="form.phone.trim()">Tel : {{ form.phone.trim() }}</span>
                <span v-if="form.phone.trim() && form.email.trim()"> &nbsp; </span>
                <span v-if="form.email.trim()">E-MAIL {{ form.email.trim() }}</span>
              </div>
              <div v-if="previewFiscalItems.length > 0" class="doc-mini-footer">
                <span v-for="(item, idx) in previewFiscalItems" :key="item.label">
                  <span v-if="idx > 0"> &nbsp; </span>{{ item.label }} : {{ item.value }}
                </span>
              </div>
            </div>
          </div>

          <!-- Preview 3: Bon de Caisse Header -->
          <div class="preview-block">
            <div class="preview-label">
              En-tête Bon de Caisse
              <span class="preview-mode-pill">
                {{ form.showroomPrefixEnabled && hasMultipleWarehouses ? 'Mode Showroom' : 'Mode Siège' }}
              </span>
            </div>
            <div class="doc-mini-sheet">
              <div class="doc-mini-title">{{ previewLegalName }}</div>
              <div v-if="previewBonSubheading" class="doc-mini-sub bold">{{ previewBonSubheading }}</div>
              <div v-if="previewBonPhone" class="doc-mini-meta">{{ previewBonPhone }}</div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.company-settings-view {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--color-primary);
  margin: 0 0 4px 0;
}

.alert-banner {
  padding: 12px 16px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
}

.alert-danger {
  background-color: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.alert-success {
  background-color: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}

.settings-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(300px, 1fr);
  gap: 20px;
  align-items: start;
}

.settings-form-col {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.settings-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
}

.section-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--color-border);
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-primary);
  margin: 0;
}

.form-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.logo-uploader {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px;
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
}

.logo-preview-box {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
}

.logo-preview-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 4px;
}

.initials-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  background-color: var(--color-primary);
  color: #ffffff;
  font-weight: 700;
  letter-spacing: 0.04em;
  flex-shrink: 0;
}

.initials-badge.lg {
  width: 48px;
  height: 48px;
  font-size: 18px;
}

.initials-badge.sm {
  width: 28px;
  height: 28px;
  font-size: 11px;
}

.logo-controls {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}

.logo-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.logo-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

.inline-error {
  font-size: 12px;
  color: var(--color-danger);
}

.toggle-box {
  padding: 12px 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-surface);
}

.toggle-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  cursor: pointer;
}

.toggle-checkbox {
  margin-top: 3px;
  width: 16px;
  height: 16px;
  accent-color: var(--color-primary);
  flex-shrink: 0;
}

.toggle-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.toggle-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.form-footer-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 8px;
  border-top: 1px solid var(--color-border);
}

/* Live Previews */
.previews-col {
  position: sticky;
  top: 80px;
}

.preview-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 20px;
}

.preview-panel-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-primary);
  margin: 0;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--color-border);
}

.preview-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.preview-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-secondary);
}

.preview-mode-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  font-size: 10px;
  color: var(--color-text-primary);
}

.app-bar-preview {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.preview-bar-logo {
  width: 28px;
  height: 28px;
  object-fit: contain;
  border-radius: var(--radius-sm);
}

.preview-bar-title {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: var(--color-primary);
}

.preview-tagline {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.preview-tab-title {
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--color-text-secondary);
  background-color: var(--color-surface);
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
}

.doc-mini-sheet {
  padding: 14px 12px;
  background-color: #ffffff;
  border: 1px solid #d1d5db;
  border-radius: var(--radius-sm);
  text-align: center;
  color: #000000;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.doc-mini-title {
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.doc-mini-sub {
  font-size: 10px;
  font-weight: 600;
  color: #222222;
  text-transform: uppercase;
}

.doc-mini-sub.bold {
  font-weight: 700;
}

.doc-mini-meta {
  font-size: 10px;
  color: #333333;
}

.doc-mini-footer {
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px solid #111111;
  font-size: 9px;
  font-weight: 600;
  color: #111111;
}

@media (max-width: 1024px) {
  .settings-grid {
    grid-template-columns: 1fr;
  }

  .previews-col {
    position: static;
  }
}

@media (max-width: 640px) {
  .form-grid-2 {
    grid-template-columns: 1fr;
  }

  .logo-uploader {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
