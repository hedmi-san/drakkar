import { createApp, watch } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { useCompanyStore } from './stores/company.store';
import './assets/styles/main.css';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);

const companyStore = useCompanyStore(pinia);
if (localStorage.getItem('token')) {
  companyStore.fetchCompanyProfile();
} else {
  companyStore.fetchPublicBranding();
}

watch(
  () => companyStore.shortName,
  (shortName) => {
    const pageTitle = (router.currentRoute.value.meta?.title as string) || shortName;
    document.title = pageTitle === shortName ? shortName : `${pageTitle} | ${shortName}`;
  },
  { immediate: true }
);

app.mount('#app');
