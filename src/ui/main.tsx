import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/800.css';
// Hebrew glyphs (each file is split by unicode-range, so Latin pages never download them)
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/700.css';
import './styles.css';
import { App } from './app.tsx';
import { requestPersistence } from '../store/storage.ts';
import { getDb } from './store.ts';

document.documentElement.dataset.theme = getDb().settings.theme;
render(<App />, document.getElementById('app')!);
registerSW({ immediate: true });
// once there is something worth keeping, ask the browser not to evict it
if (getDb().profiles.length) void requestPersistence();
