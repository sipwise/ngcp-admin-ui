import { createdEntity, fetchCreatedEntity, idFromLocation } from 'src/api/created-entity'
import { apiFetchEntity } from 'src/api/ngcpAPI'

jest.mock('src/api/ngcpAPI', () => ({ apiFetchEntity: jest.fn() }))

describe('created-entity', () => {
    beforeEach(() => jest.resetAllMocks())

    it('takes the id from the Location header', () => {
        expect(idFromLocation({ headers: { location: '/api/customercontacts/42' } })).toBe('42')
    })

    it('has no id without a Location header', () => {
        expect(idFromLocation({ headers: {} })).toBeNull()
        expect(idFromLocation(undefined)).toBeNull()
    })

    it('has no id when the Location header points to a collection', () => {
        expect(idFromLocation({ headers: { location: '/api/v2/resellers' } })).toBeNull()
    })

    it('returns the fetched entity', async () => {
        apiFetchEntity.mockResolvedValue({ id: 42, email: 'a@b.c' })
        const entity = await fetchCreatedEntity('customercontacts', { headers: { location: '/api/customercontacts/42' } })
        expect(apiFetchEntity).toHaveBeenCalledWith('customercontacts', '42', undefined)
        expect(entity).toEqual({ id: 42, email: 'a@b.c' })
    })

    it('does not fetch the collection when the id is unknown', async () => {
        expect(await fetchCreatedEntity('customercontacts', { headers: {} })).toBeNull()
        expect(apiFetchEntity).not.toHaveBeenCalled()
    })

    it('falls back to the bare id when the fetch fails', async () => {
        apiFetchEntity.mockRejectedValue(new Error('boom'))
        const entity = await fetchCreatedEntity('customercontacts', { headers: { location: '/api/customercontacts/42' } })
        expect(entity).toEqual({ id: 42 })
    })

    describe('createdEntity', () => {
        it('returns the response body when it carries the entity', async () => {
            const entity = await createdEntity('contracts', { data: { id: 7, status: 'active' }, headers: {} })
            expect(entity).toEqual({ id: 7, status: 'active' })
            expect(apiFetchEntity).not.toHaveBeenCalled()
        })

        it('unwraps the entity from an API v2 body', async () => {
            const res = {
                data: { data: [{ id: 9, name: 'x' }], total_count: 1 },
                headers: { location: '/api/v2/resellers/9' }
            }
            expect(await createdEntity('v2/resellers', res)).toEqual({ id: 9, name: 'x' })
            expect(apiFetchEntity).not.toHaveBeenCalled()
        })

        it('is null for an API v2 body with several entities', async () => {
            const res = {
                data: { data: [{ id: 9 }, { id: 10 }], total_count: 2 },
                headers: { location: '/api/v2/resellers' }
            }
            expect(await createdEntity('v2/resellers', res)).toBeNull()
            expect(apiFetchEntity).not.toHaveBeenCalled()
        })

        it('fetches through the Location header when the body is empty', async () => {
            apiFetchEntity.mockResolvedValue({ id: 9, name: 'x' })
            const entity = await createdEntity('v2/resellers', { data: '', headers: { location: '/api/v2/resellers/9' } })
            expect(apiFetchEntity).toHaveBeenCalledWith('v2/resellers', '9', undefined)
            expect(entity).toEqual({ id: 9, name: 'x' })
        })

        it('is null when there is neither a body entity nor a Location', async () => {
            expect(await createdEntity('contracts', { data: '', headers: {} })).toBeNull()
        })

        it('fetches with expand even when the body carries the entity', async () => {
            apiFetchEntity.mockResolvedValue({ id: 7, contact_id_expand: { email: 'a@b.c' } })
            const entity = await createdEntity('contracts', { data: { id: 7 }, headers: {} }, { expand: 'contact_id' })
            expect(apiFetchEntity).toHaveBeenCalledWith('contracts', 7, { params: { expand: 'contact_id' } })
            expect(entity.contact_id_expand.email).toBe('a@b.c')
        })

        it('keeps the body entity when the expanded fetch fails', async () => {
            apiFetchEntity.mockRejectedValue(new Error('boom'))
            const entity = await createdEntity('contracts', { data: { id: 7, status: 'active' }, headers: {} }, { expand: 'contact_id' })
            expect(entity).toEqual({ id: 7, status: 'active' })
        })
    })
})
