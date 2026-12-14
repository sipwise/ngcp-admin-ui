import { apiGet } from 'src/api/ngcpAPI'
import { fetchStatistics } from 'src/store/dashboard/actions'

jest.mock('src/api/ngcpAPI', () => ({
    apiGet: jest.fn()
}))

describe('fetchStatistics', () => {
    beforeEach(() => {
        apiGet.mockReset()
    })

    it('requests only the given section and commits it', async () => {
        const billing = { billing_profile_count: 3 }
        apiGet.mockResolvedValue({ data: { billing, _links: {} } })
        const commit = jest.fn()

        await fetchStatistics({ commit }, 'billing')

        expect(apiGet).toHaveBeenCalledWith({
            path: 'v2/statistics',
            config: { params: { sections: 'billing' } }
        })
        expect(commit.mock.calls).toEqual([
            ['resetStatistics', 'billing'],
            ['statisticsLoaded', { section: 'billing', data: billing, hasError: false }]
        ])
    })

    it('marks the section as failed when the API leaves it out', async () => {
        apiGet.mockResolvedValue({ data: { _links: {} } })
        const commit = jest.fn()

        await fetchStatistics({ commit }, 'system')

        expect(commit).toHaveBeenLastCalledWith('statisticsLoaded', { section: 'system', data: {}, hasError: true })
    })

    it('marks the section as failed and re-throws when the request fails', async () => {
        const error = new Error('Request failed with status code 500')
        apiGet.mockRejectedValue(error)
        const commit = jest.fn()

        await expect(fetchStatistics({ commit }, 'peerings')).rejects.toBe(error)

        expect(commit).toHaveBeenLastCalledWith('statisticsLoaded', { section: 'peerings', data: {}, hasError: true })
    })
})
