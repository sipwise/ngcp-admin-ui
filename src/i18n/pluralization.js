/**
 * Builds a vue-i18n plural rule from the CLDR plural rules of a locale (Intl.PluralRules).
 * Messages written as "singular | plural" get the singular form for the CLDR category "one",
 * so French shows "0 jour" and "1 jour" while English shows "0 days" and "1 day".
 * Messages with any other number of forms keep the vue-i18n default rule.
 * @param {string} locale a BCP 47 locale code, e.g. "fr" or "en-US"
 * @returns {function(number, number, function): number} a rule for the createI18n `pluralizationRules` option
 */
export function createPluralRule (locale) {
    const pluralRules = new Intl.PluralRules(locale)
    return function pluralRule (choice, choicesLength, defaultRule) {
        if (choicesLength !== 2) {
            return defaultRule(choice, choicesLength)
        }
        return pluralRules.select(Math.abs(choice)) === 'one' ? 0 : 1
    }
}

export const pluralizationRules = Object.fromEntries(
    ['en-US', 'de', 'es', 'fr', 'it'].map((locale) => [locale, createPluralRule(locale)])
)
