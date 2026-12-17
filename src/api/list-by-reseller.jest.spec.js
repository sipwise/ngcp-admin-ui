import { apiGetListByResellerAndUnassigned } from 'src/api/list-by-reseller'
import { apiGetList } from 'src/api/ngcpAPI'

jest.mock('src/api/ngcpAPI', () => ({
    apiGetList: jest.fn()
}))

describe('apiGetListByResellerAndUnassigned', () => {
    const stored = {
        5: [{ id: 9 }, { id: 6 }, { id: 2 }],
        $null: [{ id: 8 }, { id: 3 }]
    }
    const params = { reseller_id: 5, name: '*gold*', order_by: 'id', order_by_direction: 'desc', rows: 2 }
    const getPage = (page, rest = {}) => apiGetListByResellerAndUnassigned({
        resource: 'profilepackages',
        params: { ...params, ...rest, page }
    })
    const ids = ({ items }) => items.map(({ id }) => id)

    beforeEach(() => {
        apiGetList.mockReset()
        apiGetList.mockImplementation(async ({ params: { reseller_id: resellerId, rows, order_by_direction: direction } }) => {
            const items = stored[resellerId] ?? []
            const ordered = direction === 'desc' ? items : [...items].reverse()
            return { items: ordered.slice(0, rows), totalItems: items.length }
        })
    })

    it('merges both lists page by page without gaps or duplicates', async () => {
        expect(ids(await getPage(1))).toEqual([9, 8])
        expect(ids(await getPage(2))).toEqual([6, 3])
        expect(ids(await getPage(3))).toEqual([2])
        expect(ids(await getPage(4))).toEqual([])
    })

    it('follows the ascending order', async () => {
        expect(ids(await getPage(1, { order_by_direction: 'asc' }))).toEqual([2, 3])
    })

    it('counts the items of both lists', async () => {
        expect((await getPage(1)).totalItems).toBe(5)
    })

    it('searches in both lists', async () => {
        await getPage(1)
        expect(apiGetList.mock.calls.map(([options]) => [options.params.reseller_id, options.params.name]))
            .toEqual([[5, '*gold*'], ['$null', '*gold*']])
    })

    it('makes the plain request when no reseller is given', async () => {
        const options = { resource: 'profilepackages', params: { page: 1, rows: 2 } }
        await apiGetListByResellerAndUnassigned(options)
        expect(apiGetList.mock.calls).toEqual([[options]])
    })
})
