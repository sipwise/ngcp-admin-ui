/**
 * @jest-environment jsdom
 * @jest-environment-options {"customExportConditions": ["node", "require"]}
 */
import { flushPromises } from '@vue/test-utils'
import { i18n } from 'boot/i18n'
import {
    getCurrentLangAsV1Format,
    setLanguage
} from 'src/i18n'
import { computed } from 'vue'

// boot/i18n imports src/i18n and runs setLanguage() on import, so the real
// one can't be loaded here: build a plain legacy-mode instance instead. The export
// conditions above make jsdom resolve vue-i18n to its CJS build, not the ESM browser one.
jest.mock('boot/i18n', () => {
    const { createI18n } = jest.requireActual('vue-i18n')
    return {
        i18n: createI18n({
            locale: 'en-US',
            fallbackLocale: 'en-US',
            messages: { 'en-US': {} },
            silentTranslationWarn: true,
            silentFallbackWarn: true
        })
    }
})
jest.mock('quasar', () => ({
    Cookies: {
        get: jest.fn(),
        has: jest.fn(() => false),
        remove: jest.fn(),
        set: jest.fn()
    },
    Quasar: { lang: { set: jest.fn() } }
}))
jest.mock('quasar/lang/it', () => ({ default: {} }))
jest.mock('quasar/lang/en-US', () => ({ default: {} }))
jest.mock('src/helpers/ui', () => ({ showGlobalErrorMessage: jest.fn() }))
jest.mock('src/local-storage', () => ({ setLocal: jest.fn() }))

describe('getCurrentLangAsV1Format', () => {
    beforeEach(async () => {
        await setLanguage('en-US')
        await flushPromises()
    })

    it('returns the current language in the V1 format', async () => {
        expect(getCurrentLangAsV1Format()).toBe('en')
        await setLanguage('it')
        expect(getCurrentLangAsV1Format()).toBe('it')
    })

    it('is reactive, so computed properties using it follow a language change', async () => {
        // Proxy.vue reloads the V1 iframe from a watcher on a computed like this one
        const language = computed(() => getCurrentLangAsV1Format())
        expect(language.value).toBe('en')

        await setLanguage('it')

        expect(i18n.global.locale).toBe('it')
        expect(language.value).toBe('it')
    })
})
