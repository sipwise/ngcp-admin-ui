import { createPluralRule, pluralizationRules } from 'src/i18n/pluralization'
import { createI18n } from 'vue-i18n'

const DAYS = '{count} day | {count} days'

function translateCount (locale, value, count) {
    const i18n = createI18n({
        locale,
        missingWarn: false,
        fallbackWarn: false,
        messages: { [locale]: { [DAYS]: value } },
        pluralizationRules
    })
    return i18n.global.t(DAYS, count)
}

describe('createPluralRule', () => {
    const defaultRule = jest.fn(() => 42)

    it.each([
        ['en-US', 0, 1],
        ['en-US', 1, 0],
        ['en-US', 2, 1],
        ['en-US', 1.5, 1],
        ['fr', 0, 0],
        ['fr', 1, 0],
        ['fr', 1.5, 0],
        ['fr', 2, 1],
        ['it', 0, 1],
        ['it', 1, 0],
        ['de', 1, 0],
        ['de', 2, 1],
        ['es', 1, 0],
        ['es', 1000000, 1]
    ])('%s: %d selects form %d of "singular | plural"', (locale, choice, expected) => {
        expect(createPluralRule(locale)(choice, 2, defaultRule)).toBe(expected)
    })

    it('treats negative counts like positive ones', () => {
        expect(createPluralRule('en-US')(-1, 2, defaultRule)).toBe(0)
    })

    it('uses the vue-i18n default rule for messages without exactly two forms', () => {
        defaultRule.mockClear()
        expect(createPluralRule('fr')(5, 3, defaultRule)).toBe(42)
        expect(defaultRule).toHaveBeenCalledWith(5, 3)
    })
})

describe('pluralizationRules with vue-i18n', () => {
    it('has a rule for every locale the UI ships', () => {
        expect(Object.keys(pluralizationRules).sort()).toEqual(['de', 'en-US', 'es', 'fr', 'it'])
    })

    it.each([
        ['en-US', DAYS, 0, '0 days'],
        ['en-US', DAYS, 1, '1 day'],
        ['fr', '{count} jour | {count} jours', 0, '0 jour'],
        ['fr', '{count} jour | {count} jours', 2, '2 jours'],
        ['it', '{count} giorno | {count} giorni', 0, '0 giorni'],
        ['it', '{count} giorno | {count} giorni', 1, '1 giorno']
    ])('%s renders "%s" with %d as "%s"', (locale, value, count, expected) => {
        expect(translateCount(locale, value, count)).toBe(expected)
    })
})
