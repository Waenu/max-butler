import '@fontsource-variable/manrope';
import '@fontsource-variable/fraunces';
import './schriften.css';
import { mount } from 'svelte';
import { registerSW } from 'virtual:pwa-register';
import App from './App.svelte';
import './app.css';
import './liste.css';

// Service Worker: macht die App offline nutzbar und aktualisiert sich selbst.
registerSW({ immediate: true });

mount(App, { target: document.getElementById('app')! });
