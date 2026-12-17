import { hasResellerData, isOfOtherReseller, withoutResellerData } from 'src/helpers/customer-reseller'

const emptyForm = {
    contact_id: 5,
    external_id: 'ext',
    subscriber_email_template_id: null,
    passreset_email_template_id: null,
    invoice_email_template_id: null,
    invoice_template_id: null,
    billing_profile_id: null,
    billing_profiles: [],
    profile_package_id: null
}

describe('customer-reseller', () => {
    it('clears billing and templates and keeps the other fields and the interval dates', () => {
        const formData = {
            ...emptyForm,
            subscriber_email_template_id: 1,
            passreset_email_template_id: 2,
            invoice_email_template_id: 3,
            invoice_template_id: 4,
            billing_profile_id: 6,
            billing_profiles: [{ profile_id: 7, network_id: 8, start: '2027-01-01 00:00:00', end: null }],
            profile_package_id: 9
        }
        expect(withoutResellerData(formData)).toEqual({
            ...emptyForm,
            billing_profiles: [{ profile_id: null, network_id: null, start: '2027-01-01 00:00:00', end: null }]
        })
        expect(formData.billing_profile_id).toBe(6)
        expect(formData.billing_profiles[0].profile_id).toBe(7)
    })

    it.each([
        ['subscriber_email_template_id', 1],
        ['passreset_email_template_id', 1],
        ['invoice_email_template_id', 1],
        ['invoice_template_id', 1],
        ['billing_profile_id', 1],
        ['profile_package_id', 1],
        ['billing_profiles', [{ profile_id: 1, network_id: null }]],
        ['billing_profiles', [{ profile_id: null, network_id: 1 }]]
    ])('finds reseller data in %s', (field, value) => {
        const formData = { ...emptyForm, [field]: value }
        expect(hasResellerData(formData)).toBe(true)
        expect(hasResellerData(withoutResellerData(formData))).toBe(false)
    })

    it('finds no reseller data in an untouched form', () => {
        expect(hasResellerData(emptyForm)).toBe(false)
        expect(hasResellerData({})).toBe(false)
    })

    it.each([
        ['another reseller', { reseller_id: 2 }, 1, true],
        ['the same reseller', { reseller_id: 1 }, 1, false],
        ['no reseller', { reseller_id: null }, 1, false],
        ['an unknown reseller', { id: 5 }, 1, false],
        ['a reseller while the one of the customer is unknown', { reseller_id: 2 }, null, false],
        ['no entity', null, 1, false]
    ])('compares the resellers: %s', (name, entity, resellerId, expected) => {
        expect(isOfOtherReseller(entity, resellerId)).toBe(expected)
    })
})
