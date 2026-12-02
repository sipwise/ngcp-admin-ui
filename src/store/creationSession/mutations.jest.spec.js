import {
    enterSession,
    formToForm,
    goToNextForm,
    goToPrevForm,
    leaveSession
} from 'src/store/creationSession/mutations'
import state from 'src/store/creationSession/state'

describe('creationSession mutations', () => {
    let s

    beforeEach(() => {
        s = state()
    })

    describe('goToPrevForm', () => {
        it('selects the created entity in the field it was requested for', () => {
            goToNextForm(s, { fromPath: '/a', toPath: '/b', formData: { name: 'x' }, field: 'contact_id' })
            goToPrevForm(s, { entity: { id: 7, email: 'a@b.c' } })
            expect(s.currentFromPath).toBe('/a')
            expect(s.currentFormData).toEqual({ name: 'x', contact_id: 7 })
            expect(s.currentCreatedEntities).toEqual({ contact_id: { id: 7, email: 'a@b.c' } })
            expect(s.forms).toHaveLength(0)
        })

        it('works when the form had no form data', () => {
            goToNextForm(s, { fromPath: '/a', toPath: '/b', field: 'contact_id' })
            goToPrevForm(s, { entity: { id: 7 } })
            expect(s.currentFormData).toEqual({ contact_id: 7 })
        })

        it('keeps the form data untouched without an entity', () => {
            goToNextForm(s, { fromPath: '/a', toPath: '/b', formData: { name: 'x' }, field: 'contact_id' })
            goToPrevForm(s)
            expect(s.currentFormData).toEqual({ name: 'x' })
            expect(s.currentCreatedEntities).toEqual({})
        })

        it('keeps the form data untouched when the button had no field', () => {
            goToNextForm(s, { fromPath: '/a', toPath: '/b', formData: { name: 'x' } })
            goToPrevForm(s, { entity: { id: 7 } })
            expect(s.currentFormData).toEqual({ name: 'x' })
            expect(s.currentCreatedEntities).toEqual({})
        })

        it('resets everything when there is no previous form', () => {
            s.currentFormData = { a: 1 }
            s.currentCreatedEntities = { x: { id: 1 } }
            goToPrevForm(s, { entity: { id: 2 } })
            expect(s.currentFromPath).toBeNull()
            expect(s.currentFormData).toBeNull()
            expect(s.currentCreatedEntities).toEqual({})
        })
    })

    describe('several entities created for the same form', () => {
        beforeEach(() => {
            goToNextForm(s, { fromPath: '/a', toPath: '/b', formData: {}, field: 'billing_profile_id' })
            goToPrevForm(s, { entity: { id: 13, name: 'bp' } })
        })

        it('keeps the earlier entities while a nested form is open and after it', () => {
            goToNextForm(s, { fromPath: '/a', toPath: '/c', formData: { billing_profile_id: 13 }, field: 'contact_id' })
            expect(s.currentCreatedEntities).toEqual({})
            goToPrevForm(s, { entity: { id: 7 } })
            expect(s.currentFormData).toEqual({ billing_profile_id: 13, contact_id: 7 })
            expect(s.currentCreatedEntities).toEqual({
                billing_profile_id: { id: 13, name: 'bp' },
                contact_id: { id: 7 }
            })
        })

        it('drops an entity the user replaced with another option', () => {
            goToNextForm(s, { fromPath: '/a', toPath: '/c', formData: { billing_profile_id: 5 }, field: 'contact_id' })
            goToPrevForm(s, { entity: { id: 7 } })
            expect(s.currentCreatedEntities).toEqual({ contact_id: { id: 7 } })
        })

        it('does not pass the entities of a nested form to its parent', () => {
            goToNextForm(s, { fromPath: '/a', toPath: '/c', formData: { billing_profile_id: 13 }, field: 'contact_id' })
            goToNextForm(s, { fromPath: '/c', toPath: '/d', formData: {}, field: 'reseller_id' })
            goToPrevForm(s, { entity: { id: 3 } })
            expect(s.currentCreatedEntities).toEqual({ reseller_id: { id: 3 } })
            goToPrevForm(s, { entity: { id: 7 } })
            expect(s.currentCreatedEntities).toEqual({
                billing_profile_id: { id: 13, name: 'bp' },
                contact_id: { id: 7 }
            })
        })

        it('restores them when going back with the browser', () => {
            goToNextForm(s, { fromPath: '/a', toPath: '/c', formData: { billing_profile_id: 13 }, field: 'contact_id' })
            formToForm(s, { fromPath: '/c', toPath: '/a' })
            expect(s.currentFormData).toEqual({ billing_profile_id: 13 })
            expect(s.currentCreatedEntities).toEqual({ billing_profile_id: { id: 13, name: 'bp' } })
        })
    })

    describe('clearing the created entities', () => {
        beforeEach(() => {
            s.currentCreatedEntities = { contact_id: { id: 7 } }
        })

        it('on enterSession', () => {
            enterSession(s, { originPath: '/a' })
            expect(s.currentCreatedEntities).toEqual({})
        })

        it('on leaveSession', () => {
            leaveSession(s)
            expect(s.currentCreatedEntities).toEqual({})
        })
    })
})
