import {
    BILLING_DEFINITION,
    buildCustomerBillingPayload,
    customerBillingDefinition,
    customerChanges,
    normalizeCustomerFields
} from 'src/helpers/customer-billing'

const scheduled = {
    profile_id: 3,
    network_id: 7,
    start: '2027-01-01 00:00:00',
    stop: null,
    effective_start_time: '2027-01-01 00:00:00'
}

function formData (definition) {
    return {
        status: 'active',
        contact_id: 5,
        billing_profile_definition: definition,
        billing_profile_id: 2,
        billing_profiles: [scheduled],
        profile_package_id: 9
    }
}

describe('customerBillingDefinition', () => {
    it('is package when the customer has a profile package, even with future profiles', () => {
        expect(customerBillingDefinition({ profile_package_id: 9, billing_profiles: [scheduled] }))
            .toBe(BILLING_DEFINITION.PACKAGE)
    })

    it('is profiles when the customer has future billing profiles', () => {
        expect(customerBillingDefinition({ profile_package_id: null, billing_profiles: [scheduled] }))
            .toBe(BILLING_DEFINITION.SCHEDULE)
    })

    it('is id otherwise, whatever the API returned', () => {
        expect(customerBillingDefinition({
            profile_package_id: null,
            billing_profiles: [],
            billing_profile_definition: 'package'
        })).toBe(BILLING_DEFINITION.PROFILE)
        expect(customerBillingDefinition(null)).toBe(BILLING_DEFINITION.PROFILE)
    })
})

describe('buildCustomerBillingPayload', () => {
    it('sends only billing_profile_id for a single profile', () => {
        expect(buildCustomerBillingPayload(formData('id'))).toEqual({
            status: 'active',
            contact_id: 5,
            billing_profile_definition: 'id',
            billing_profile_id: 2
        })
    })

    it('sends billing_profile_id on edit too, even when unchanged', () => {
        expect(buildCustomerBillingPayload(formData('id'), { isEdit: true })).toMatchObject({
            billing_profile_definition: 'id',
            billing_profile_id: 2
        })
    })

    it('falls back to a single profile for an unknown definition', () => {
        const payload = buildCustomerBillingPayload(formData(undefined))
        expect(payload.billing_profile_definition).toBe('id')
        expect(payload).not.toHaveProperty('billing_profiles')
        expect(payload).not.toHaveProperty('profile_package_id')
    })

    it('starts a schedule with the open interval of the initial profile on creation', () => {
        const payload = buildCustomerBillingPayload(formData('profiles'))
        expect(payload).toEqual({
            status: 'active',
            contact_id: 5,
            billing_profile_definition: 'profiles',
            billing_profiles: [
                { profile_id: 2, network_id: null, start: null, stop: null },
                { profile_id: 3, network_id: 7, start: '2027-01-01 00:00:00', stop: null }
            ]
        })
    })

    it('sends only the future intervals of a schedule on edit', () => {
        const payload = buildCustomerBillingPayload(formData('profiles'), { isEdit: true })
        expect(payload.billing_profiles).toEqual([
            { profile_id: 3, network_id: 7, start: '2027-01-01 00:00:00', stop: null }
        ])
        expect(payload).not.toHaveProperty('billing_profile_id')
        expect(payload).not.toHaveProperty('profile_package_id')
    })

    it('sends an empty schedule on edit, which clears the planned changes', () => {
        const payload = buildCustomerBillingPayload(
            { ...formData('profiles'), billing_profiles: [] },
            { isEdit: true }
        )
        expect(payload.billing_profiles).toEqual([])
    })

    it('sends only profile_package_id for a package', () => {
        expect(buildCustomerBillingPayload(formData('package'))).toEqual({
            status: 'active',
            contact_id: 5,
            billing_profile_definition: 'package',
            profile_package_id: 9
        })
    })

    it('keeps a null package on edit, which removes the package', () => {
        const payload = buildCustomerBillingPayload(
            { ...formData('package'), profile_package_id: null },
            { isEdit: true }
        )
        expect(payload).toHaveProperty('profile_package_id', null)
        expect(payload).not.toHaveProperty('billing_profile_id')
        expect(payload).not.toHaveProperty('billing_profiles')
    })

    it('does not change the given data', () => {
        const data = formData('profiles')
        const copy = structuredClone(data)
        buildCustomerBillingPayload(data)
        expect(data).toEqual(copy)
    })
})

describe('customerChanges', () => {
    const stored = { ...formData('id'), profile_package_id: null }

    it('is empty when nothing changed, whatever the definition', () => {
        expect(customerChanges({ ...stored }, stored)).toEqual({})
        expect(customerChanges({ ...stored, billing_profile_definition: 'profiles' }, stored)).toEqual({})
        expect(customerChanges({ ...stored, billing_profile_definition: 'package' }, stored)).toEqual({})
    })

    it.each(['id', 'profiles', 'package'])('leaves the billing out when only another field changed (%s)', (definition) => {
        const customer = { ...formData(definition) }
        expect(customerChanges({ ...customer, status: 'locked' }, customer)).toEqual({ status: 'locked' })
    })

    it('puts the definition before its changed billing field', () => {
        const changes = customerChanges({ ...stored, billing_profile_id: 4 }, stored)
        expect(Object.entries(changes)).toEqual([
            ['billing_profile_definition', 'id'],
            ['billing_profile_id', 4]
        ])
    })

    it('ignores changes to the fields of the other definitions', () => {
        expect(customerChanges({ ...stored, billing_profiles: [], profile_package_id: 9 }, stored)).toEqual({})
    })

    it('sends the whole schedule, without extra fields, when an interval changed', () => {
        const changes = customerChanges({
            ...stored,
            billing_profile_definition: 'profiles',
            billing_profiles: [{ ...scheduled, stop: '2027-02-01 00:00:00' }]
        }, stored)
        expect(changes).toEqual({
            billing_profile_definition: 'profiles',
            billing_profiles: [
                { profile_id: 3, network_id: 7, start: '2027-01-01 00:00:00', stop: '2027-02-01 00:00:00' }
            ]
        })
    })

    it('sends an empty schedule when all the intervals were removed', () => {
        expect(customerChanges({
            ...stored,
            billing_profile_definition: 'profiles',
            billing_profiles: []
        }, stored)).toEqual({ billing_profile_definition: 'profiles', billing_profiles: [] })
    })

    it.each([
        ['id', { billing_profile_id: 4 }],
        ['profiles', { billing_profiles: [] }]
    ])('changes the billing of a customer with a package without sending the package (%s)', (definition, change) => {
        const customer = { ...stored, billing_profile_definition: 'package', profile_package_id: 9 }
        expect(customerChanges({ ...customer, billing_profile_definition: definition, ...change }, customer))
            .toEqual({ billing_profile_definition: definition, ...change })
    })

    it('sends a null package when it was cleared', () => {
        const customer = formData('package')
        expect(customerChanges({ ...customer, profile_package_id: null }, customer))
            .toEqual({ billing_profile_definition: 'package', profile_package_id: null })
    })
})

describe('normalizeCustomerFields', () => {
    const stored = { status: 'active', external_id: null, max_subscribers: 5, vat_rate: 0 }

    it('finds no change when a number is typed again', () => {
        const edited = { ...stored, max_subscribers: '5', vat_rate: '0' }
        expect(normalizeCustomerFields(edited)).toEqual(stored)
    })

    it('turns emptied fields into null', () => {
        expect(normalizeCustomerFields({ ...stored, external_id: '', max_subscribers: '' }))
            .toEqual({ ...stored, max_subscribers: null })
    })

    it('treats missing fields as null', () => {
        expect(normalizeCustomerFields({ status: 'active' }))
            .toEqual({ status: 'active', external_id: null, max_subscribers: null, vat_rate: null })
    })
})
