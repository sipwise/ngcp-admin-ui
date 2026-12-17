import { contractLabel, idAndNameLabel } from 'src/filters/resource'

describe('contractLabel', () => {
    const contact = { id: 3, email: 'billing@example.com' }

    it('shows id, email and external id', () => {
        expect(contractLabel({ id: 12, external_id: 'ACME-42', contact_id_expand: contact }))
            .toBe('12 - billing@example.com (ACME-42)')
    })

    it('leaves out the email when the contract has no expanded contact', () => {
        expect(contractLabel({ id: 12, external_id: 'ACME-42' })).toBe('12 (ACME-42)')
    })

    it('leaves out the email when the contact has none', () => {
        expect(contractLabel({ id: 12, contact_id_expand: { id: 3, email: null } })).toBe('12')
    })

    it('keeps a numeric external id distinguishable from the email', () => {
        expect(contractLabel({ id: 12, external_id: 345 })).toBe('12 (345)')
    })

    it.each([null, undefined, '', '   '])('leaves out an external id of %p', (externalId) => {
        expect(contractLabel({ id: 12, external_id: externalId, contact_id_expand: contact }))
            .toBe('12 - billing@example.com')
    })

    it('trims the external id', () => {
        expect(contractLabel({ id: 12, external_id: ' ACME-42 ' })).toBe('12 (ACME-42)')
    })

    it('uses the given contact instead of the expanded one', () => {
        const expanded = { id: 4, email: 'old@example.com' }
        expect(contractLabel({ id: 12, contact_id_expand: expanded }, contact))
            .toBe('12 - billing@example.com')
    })

    it('returns null without a contract', () => {
        expect(contractLabel(null)).toBeNull()
        expect(contractLabel(undefined)).toBeNull()
    })
})

describe('idAndNameLabel', () => {
    it('shows id and name', () => {
        expect(idAndNameLabel({ id: 12, name: 'Gold' })).toBe('#12 - Gold')
    })

    it.each([null, undefined])('shows only the id when the name is %p', (name) => {
        expect(idAndNameLabel({ id: 12, name })).toBe('#12')
    })
})
