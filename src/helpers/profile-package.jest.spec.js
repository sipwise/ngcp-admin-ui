import { hasPackageProfiles, withoutPackageProfiles } from 'src/helpers/profile-package'

const emptyRow = { profile_id: null, network_id: null }
const emptyForm = {
    name: 'package',
    reseller_id: 5,
    initial_profiles: [emptyRow],
    underrun_profiles: [],
    topup_profiles: []
}

describe('profile-package', () => {
    it('clears the profiles and networks and keeps the rows and the other fields', () => {
        const formData = {
            ...emptyForm,
            initial_profiles: [{ profile_id: 1, network_id: null }, { profile_id: 2, network_id: 3 }],
            underrun_profiles: [{ profile_id: 4, network_id: 5 }],
            topup_profiles: [{ profile_id: 6, network_id: null }]
        }
        expect(withoutPackageProfiles(formData)).toEqual({
            ...emptyForm,
            initial_profiles: [emptyRow, emptyRow],
            underrun_profiles: [emptyRow],
            topup_profiles: [emptyRow]
        })
        expect(formData.initial_profiles[1]).toEqual({ profile_id: 2, network_id: 3 })
    })

    it.each([
        ['initial_profiles', { profile_id: 1, network_id: null }],
        ['initial_profiles', { profile_id: null, network_id: 1 }],
        ['underrun_profiles', { profile_id: 1, network_id: null }],
        ['topup_profiles', { profile_id: null, network_id: 1 }]
    ])('finds a chosen profile or network in %s', (field, row) => {
        const formData = { ...emptyForm, [field]: [emptyRow, row] }
        expect(hasPackageProfiles(formData)).toBe(true)
        expect(hasPackageProfiles(withoutPackageProfiles(formData))).toBe(false)
    })

    it('finds nothing in an untouched form', () => {
        expect(hasPackageProfiles(emptyForm)).toBe(false)
        expect(hasPackageProfiles({})).toBe(false)
    })
})
