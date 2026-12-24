import '@fontsource-variable/manrope';
import '@fontsource-variable/fraunces';
import './schriften.css';
import { mount } from 'svelte';
import { registerSW } from 'virtual:pwa-register';
import { starteRueckmeldung } from './lib/rueckmeldung';
import App from './App.svelte';
import './app.css';
import './components/app.css';
import './liste.css';

// Service Worker: macht die App offline nutzbar und aktualisiert sich selbst.
registerSW({ immediate: true });

starteRueckmeldung();
mount(App, { target: document.getElementById('app')! });

// Chrome bitten, die Daten der App nicht von selbst zu löschen (ein von Hand ausgelöstes «Websitedaten löschen» verhindert das nicht).
void navigator.storage?.persist?.().catch(() => {});
