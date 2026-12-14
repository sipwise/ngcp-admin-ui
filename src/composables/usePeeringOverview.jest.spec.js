/**
 * @jest-environment jsdom
 */
import { createWaitModule, mountComposable } from 'src/composables/composableTestHelpers'
import { usePeeringOverview } from 'src/composables/usePeeringOverview'
import { WAIT_PAGE } from 'src/constants'
import { createStore } from 'vuex'

describe('usePeeringOverview', () => {
    let store
    let downloadOverviewCsv

    beforeEach(() => {
        downloadOverviewCsv = jest.fn()
        store = createStore({
            modules: {
                wait: createWaitModule(),
                peering: {
                    namespaced: true,
                    actions: { downloadOverviewCsv }
                }
            }
        })
    })

    it('downloadCsv() dispatches the CSV download while the page waiter is active', async () => {
        const { result } = mountComposable(usePeeringOverview, store)
        let loadingDuringDownload = null
        downloadOverviewCsv.mockImplementation(() => {
            loadingDuringDownload = result.loading.value
        })
        const payload = { direction: 'inbound', params: { pattern: '*x*' } }

        await result.downloadCsv(payload)

        expect(downloadOverviewCsv).toHaveBeenCalledWith(expect.anything(), payload)
        expect(loadingDuringDownload).toBe(true)
        expect(result.loading.value).toBe(false)
        expect(store.getters['wait/is'](WAIT_PAGE)).toBe(false)
    })

    it('downloadCsv() ends the waiter and re-throws when the download fails', async () => {
        downloadOverviewCsv.mockRejectedValue(new Error('422'))
        const { result } = mountComposable(usePeeringOverview, store)

        await expect(result.downloadCsv({ direction: 'outbound', params: {} })).rejects.toThrow('422')
        expect(result.loading.value).toBe(false)
    })
})
