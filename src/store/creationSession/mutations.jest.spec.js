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
            expect(s.currentField).toBe('contact_id')
            expect(s.currentCreatedEntity).toEqual({ id: 7, email: 'a@b.c' })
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
            expect(s.currentField).toBeNull()
            expect(s.currentCreatedEntity).toBeNull()
        })

        it('keeps the form data untouched when the button had no field', () => {
            goToNextForm(s, { fromPath: '/a', toPath: '/b', formData: { name: 'x' } })
            goToPrevForm(s, { entity: { id: 7 } })
            expect(s.currentFormData).toEqual({ name: 'x' })
            expect(s.currentCreatedEntity).toBeNull()
        })

        it('resets everything when there is no previous form', () => {
            s.currentFormData = { a: 1 }
            s.currentField = 'x'
            s.currentCreatedEntity = { id: 1 }
            goToPrevForm(s, { entity: { id: 2 } })
            expect(s.currentFromPath).toBeNull()
            expect(s.currentFormData).toBeNull()
            expect(s.currentField).toBeNull()
            expect(s.currentCreatedEntity).toBeNull()
        })
    })

    describe('clearing the created entity', () => {
        beforeEach(() => {
            s.currentField = 'contact_id'
            s.currentCreatedEntity = { id: 7 }
        })

        it('on goToNextForm', () => {
            goToNextForm(s, { fromPath: '/a', toPath: '/b', formData: {} })
            expect(s.currentField).toBeNull()
            expect(s.currentCreatedEntity).toBeNull()
        })

        it('on enterSession', () => {
            enterSession(s, { originPath: '/a' })
            expect(s.currentField).toBeNull()
            expect(s.currentCreatedEntity).toBeNull()
        })

        it('on leaveSession', () => {
            leaveSession(s)
            expect(s.currentField).toBeNull()
            expect(s.currentCreatedEntity).toBeNull()
        })

        it('on formToForm when going back', () => {
            s.forms.push({ fromPath: '/a', toPath: '/b', formData: { n: 1 } })
            formToForm(s, { fromPath: '/b', toPath: '/a' })
            expect(s.currentFormData).toEqual({ n: 1 })
            expect(s.currentField).toBeNull()
            expect(s.currentCreatedEntity).toBeNull()
        })
    })
})
