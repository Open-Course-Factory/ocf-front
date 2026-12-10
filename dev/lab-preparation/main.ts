import { createApp, h } from 'vue'
import { createI18n } from 'vue-i18n'
import '@fontsource-variable/inter'
import '../../src/style.css'
import '../../src/assets/styles/main.css'
import ScenarioProvisioningOverlay from '../../src/components/Terminal/ScenarioProvisioningOverlay.vue'
import { preparationOutcome } from '../../src/utils/labPreparation'
import { scenarios } from './scenarios'

const query = new URLSearchParams(location.search)
const preparation = scenarios[query.get('scenario') ?? 'incus']
const lang = query.get('lang') ?? 'fr'
// As useTheme: both the attribute and the class.
const theme = query.get('theme') === 'dark' ? 'dark' : 'light'
document.documentElement.setAttribute('data-theme', theme)
document.documentElement.classList.toggle('dark', theme === 'dark')

// The overlay sits where it does in a lab run: over the console, beside the map.
const page = () => h('div', { class: 'preview-run' }, [
  h('aside', { class: 'preview-map' }),
  h('section', { class: 'preview-console' }, [
    h(ScenarioProvisioningOverlay, {
      preparation,
      ready: preparationOutcome(preparation.parts) === 'ready',
      cancellable: true
    }, {
      'ready-action': () => h('button', { class: 'btn btn-primary' }, lang === 'fr' ? 'Commencer le lab' : 'Start the lab')
    })
  ])
])

const style = document.createElement('style')
style.textContent = `
  body { margin: 0; background: var(--color-bg-secondary); }
  .preview-run { display: grid; grid-template-columns: 340px 1fr; gap: var(--spacing-sm); height: 100vh; padding: 64px var(--spacing-sm) var(--spacing-sm); box-sizing: border-box; }
  .preview-map { background: var(--color-bg-primary); border: 1px solid var(--color-border-light); border-radius: var(--border-radius-md); }
  .preview-console { position: relative; }
  *, *::before, *::after { animation-play-state: paused !important; }
`
document.head.appendChild(style)

createApp(page).use(createI18n({ legacy: false, locale: lang, fallbackLocale: 'en', messages: { en: {}, fr: {} } })).mount('#app')
