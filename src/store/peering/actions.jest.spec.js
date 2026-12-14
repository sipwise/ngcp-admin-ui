import { apiDownloadFile } from 'src/api/ngcpAPI'
import { downloadOverviewCsv } from 'src/store/peering/actions'

jest.mock('src/api/ngcpAPI', () => ({
    apiDownloadFile: jest.fn(() => Promise.resolve()),
    apiPostMinimal: jest.fn(),
    apiPut: jest.fn(),
    apiPutMinimal: jest.fn()
}))
jest.mock('src/api/ngcpPanelAPI', () => ({
    ajaxGet: jest.fn()
}))

describe('peering overview actions', () => {
    beforeEach(() => {
        apiDownloadFile.mockClear()
    })

    describe('downloadOverviewCsv', () => {
        it.each([
            ['outbound', 'v2/peerings/overview/rules'],
            ['inbound', 'v2/peerings/overview/inbound-rules']
        ])('requests the %s CSV with the given params', async (direction, resource) => {
            const params = { group_name: '*a*', order_by: 'rule_id', order_by_direction: 'asc' }
            await downloadOverviewCsv({}, { direction, params })
            expect(apiDownloadFile).toHaveBeenCalledWith({
                apiGetOptions: {
                    resource,
                    config: { params, headers: { Accept: 'text/csv' } }
                },
                defaultFileName: `peering_overview_${direction}.csv`,
                defaultContentType: 'text/csv'
            })
        })

        it('falls back to the outbound CSV for an unknown direction', async () => {
            await downloadOverviewCsv({}, { direction: 'sideways', params: {} })
            expect(apiDownloadFile.mock.calls[0][0].apiGetOptions.resource).toBe('v2/peerings/overview/rules')
        })
    })
})
