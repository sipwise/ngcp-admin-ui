/* eslint-disable import/extensions */
import { i18n } from 'boot/i18n'
import { Cookies, Quasar } from 'quasar'
import { showGlobalErrorMessage } from 'src/helpers/ui'
import de from 'src/i18n/de.json'
import enUs from 'src/i18n/en.json'
import es from 'src/i18n/es.json'
import fr from 'src/i18n/fr.json'
import it from 'src/i18n/it.json'
import { setLocal } from 'src/local-storage'

export const defaultLocale = 'en-US'
export default {
    'en-US': patchKeysForFallback(enUs),
    fr: patchKeysForFallback(fr),
    de: patchKeysForFallback(de),
    es: patchKeysForFallback(es),
    it: patchKeysForFallback(it)
}

const loadedLanguages = [defaultLocale]
async function loadLanguageAsync (lang) {
    if (i18n.global.locale !== lang && !loadedLanguages.includes(lang)) {
        const language = lang === 'en-US' ? 'en' : lang
        await import(
            /* webpackChunkName: "lang-[request]" */
            `./${language}`
        ).then(
            (messages) => {
                i18n.global.setLocaleMessage(lang, patchKeysForFallback(messages.default))
                loadedLanguages.push(lang)
            }
        ).catch((e) => {
            // eslint-disable-next-line no-console
            console.error(e)
            i18n.global.setLocaleMessage(lang, {})
            showGlobalErrorMessage(i18n.global.t('Unable to load "{language}" language', { language }))
        })
    }
}

export async function setLanguage (lang) {
    const language = !lang || lang === 'en-us' ? 'en-US' : lang
    await loadLanguageAsync(language)
    setLocal('language', language)
    i18n.global.locale = language
    import(
    /* webpackInclude: /(en-US|de|es|fr|it)\.js$/ */
        `quasar/lang/${language}`
    ).then((qLang) => {
        Quasar.lang.set(qLang.default)
    })

    // deliver text translation into CSS
    const root = document.documentElement
    root.style.setProperty('--aui-required-mark-text-i18n', `"${i18n.global.t(' (mandatory field)')}"`)

    storeLanguageV1(language)
}

/**
 * It converts language code from V2 (new AUI) to V1 UI (old Panel) format
 * @param {string} lang
 * @returns {string}
 */
export function convertLangV2toV1 (lang) {
    return lang === 'en-US' ? 'en' : lang
}

/**
 * It converts language code from V1 (old Panel) to V2 UI (new AUI) format
 * @param {string} lang
 * @returns {string}
 */
export function convertLangV1toV2 (lang) {
    return ['en', 'i-default'].includes(lang) ? 'en-us' : lang
}

/**
 * Get currently active language code from V1 UI (old Panel)
 * @returns {string}
 */
export function getLanguageFromV1 () {
    const lang = Cookies.get('ngcp_panel_lang')
    return convertLangV1toV2(lang)
}

/**
 * set language cookie for V1 UI (old Panel). Important: it will not change the page language itself in V1
 * @param lang
 */
export function storeLanguageV1 (lang) {
    if (Cookies.has('ngcp_panel_lang')) {
        Cookies.remove('ngcp_panel_lang')
        Cookies.set('ngcp_panel_lang', convertLangV2toV1(lang), {
            expires: '60d',
            path: '/'
        })
    }
}

/**
 * Reads the reactive global locale, so computed properties and watchers that call it
 * (e.g. the `lang` of the V1 iframe in Proxy.vue) update when the language changes.
 * @returns {string}
 */
export function getCurrentLangAsV1Format () {
    return convertLangV2toV1(i18n.global.locale)
}

function patchKeysForFallback (messages = {}) {
    // Note: not translated keys may be defined as keys with empty string value. We should delete or replace such keys
    // with null or undefined value to allow VueI18n language fallback mechanism works properly
    Object.entries(messages).forEach(([key, value]) => {
        if (typeof value === 'string' && value.trim() === '') {
            messages[key] = undefined
        }
    })
    return messages
}
