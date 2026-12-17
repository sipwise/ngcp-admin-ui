import {
    billingProfileStart,
    customerBillingProfileStates,
    prepareBillingProfileFormData
} from 'src/helpers/billing-profile'

const now = new Date('2026-12-16T12:00:00')

function entry (profileId, start = null, stop = null, networkId = null) {
    return { profile_id: profileId, network_id: networkId, start, stop }
}

function states (billingProfileId, entries, scheduled = []) {
    return customerBillingProfileStates({
        billing_profile_id: billingProfileId,
        all_billing_profiles: [...entries, ...scheduled],
        billing_profiles: scheduled
    }, now)
}

describe('customerBillingProfileStates', () => {
    it('tells past, current and scheduled entries apart', () => {
        expect(states(2, [
            entry(1),
            entry(2, '2026-06-01 00:00:00')
        ], [
            entry(3, '2027-01-01 00:00:00')
        ])).toEqual(['inactive', 'current', 'scheduled'])
    })

    it('returns to the older running entry when the newest started one has ended', () => {
        expect(states(1, [
            entry(1),
            entry(2, '2026-06-01 00:00:00', '2026-07-01 00:00:00')
        ])).toEqual(['current', 'inactive'])
    })

    it('skips an ended entry with the current profile', () => {
        expect(states(1, [
            entry(1),
            entry(1, '2026-06-01 00:00:00', '2026-07-01 00:00:00')
        ])).toEqual(['current', 'inactive'])
    })

    it('marks all entries with the same start, as a package with networks creates them', () => {
        expect(states(3, [
            entry(1),
            entry(2, '2026-06-01 00:00:00'),
            entry(3, '2026-06-01 00:00:00', null, 7)
        ])).toEqual(['inactive', 'current', 'current'])
    })

    it('marks one entry per network when several have the same start', () => {
        expect(states(1, [
            entry(119, '2026-12-16 10:00:00'),
            entry(5, '2026-12-16 10:00:00', null, 7),
            entry(6, '2026-12-16 10:00:00', null, 7),
            entry(1, '2026-12-16 10:00:00')
        ])).toEqual(['inactive', 'inactive', 'current', 'current'])
    })

    it('does not mark an ended entry with the same start', () => {
        expect(states(3, [
            entry(2, '2026-06-01 00:00:00', '2026-07-01 00:00:00', 7),
            entry(3, '2026-06-01 00:00:00')
        ])).toEqual(['inactive', 'current'])
    })

    it('trusts the API when the current entry has already ended for the browser', () => {
        expect(states(2, [
            entry(1),
            entry(2, '2026-12-01 00:00:00', '2026-12-16 11:30:00')
        ])).toEqual(['inactive', 'current'])
    })

    it('marks nothing as current when the profile is not listed', () => {
        expect(states(9, [entry(1)])).toEqual(['inactive'])
        expect(customerBillingProfileStates(null, now)).toEqual([])
    })
})

describe('billingProfileStart', () => {
    it.each([
        ['the start', { start: '2026-06-01 00:00:00', effective_start_time: '2026-06-01 00:00:00' }, '2026-06-01 00:00:00'],
        ['the effective start without a start', { start: null, effective_start_time: '2026-07-01 00:00:00' }, '2026-07-01 00:00:00'],
        ['nothing for the epoch', { start: null, effective_start_time: '1970-01-01 01:00:00' }, null],
        ['nothing for the epoch west of UTC', { start: null, effective_start_time: '1969-12-31 19:00:00' }, null],
        ['nothing without dates', {}, null]
    ])('returns %s', (_, entry, expected) => {
        expect(billingProfileStart(entry)).toBe(expected)
    })
})

describe('prepareBillingProfileFormData', () => {
    it('renames stop to end for the form and back for the API', () => {
        const data = { id: 1, billing_profiles: [entry(2, '2026-06-01 00:00:00', '2026-07-01 00:00:00')] }
        const formData = prepareBillingProfileFormData(data)

        expect(formData.billing_profiles).toEqual([
            { profile_id: 2, network_id: null, start: '2026-06-01 00:00:00', end: '2026-07-01 00:00:00' }
        ])
        expect(prepareBillingProfileFormData(formData, false)).toEqual(data)
    })

    it('sets an empty end for an entry without one', () => {
        expect(prepareBillingProfileFormData({ all_billing_profiles: [{ profile_id: 2 }] }).all_billing_profiles)
            .toEqual([{ profile_id: 2, end: null }])
    })

    it('leaves the source data unchanged when the result is edited', () => {
        const data = { billing_profiles: [], all_billing_profiles: [entry(1)] }
        const formData = prepareBillingProfileFormData(data)
        formData.billing_profiles.push(entry(2))
        formData.all_billing_profiles[0].profile_id = 3

        expect(data).toEqual({ billing_profiles: [], all_billing_profiles: [entry(1)] })
    })
})
