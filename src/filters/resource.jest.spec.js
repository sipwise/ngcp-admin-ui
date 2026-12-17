import { idAndNameLabel } from 'src/filters/resource'

describe('idAndNameLabel', () => {
    it('shows id and name', () => {
        expect(idAndNameLabel({ id: 12, name: 'Gold' })).toBe('#12 - Gold')
    })

    it.each([null, undefined])('shows only the id when the name is %p', (name) => {
        expect(idAndNameLabel({ id: 12, name })).toBe('#12')
    })
})
