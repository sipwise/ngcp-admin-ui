/**
 * @jest-environment jsdom
 */
import { createWaitModule, mountComposable } from 'src/composables/composableTestHelpers'
import { useDashboardStatistics } from 'src/composables/useDashboardStatistics'
import * as mutations from 'src/store/dashboard/mutations'
import state from 'src/store/dashboard/state'
import { createStore } from 'vuex'

describe('useDashboardStatistics', () => {
    let store
    let fetchStatistics

    beforeEach(() => {
        fetchStatistics = jest.fn(({ commit }, section) => {
            commit('statisticsLoaded', { section, data: { group_count: 4 }, hasError: false })
        })
        store = createStore({
            modules: {
                wait: createWaitModule(),
                dashboard: {
                    namespaced: true,
                    state,
                    mutations,
                    actions: { fetchStatistics }
                }
            }
        })
    })

    it('exposes empty statistics and no error before loading', () => {
        const { result } = mountComposable(() => useDashboardStatistics('peerings'), store)

        expect(result.statistics.value).toEqual({})
        expect(result.hasError.value).toBe(false)
        expect(result.loading.value).toBe(false)
    })

    it('load() fetches its own section and exposes it', async () => {
        const { result } = mountComposable(() => useDashboardStatistics('peerings'), store)

        await result.load()

        expect(fetchStatistics).toHaveBeenCalledWith(expect.anything(), 'peerings')
        expect(result.statistics.value).toEqual({ group_count: 4 })
    })

    it('is loading while the section is fetched', async () => {
        let loadingDuringFetch = null
        const { result } = mountComposable(() => useDashboardStatistics('peerings'), store)
        fetchStatistics.mockImplementation(() => {
            loadingDuringFetch = result.loading.value
        })

        await result.load()

        expect(loadingDuringFetch).toBe(true)
        expect(result.loading.value).toBe(false)
    })

    it('keeps the sections of the cards apart', async () => {
        const peerings = mountComposable(() => useDashboardStatistics('peerings'), store).result
        const billing = mountComposable(() => useDashboardStatistics('billing'), store).result
        store.commit('dashboard/statisticsLoaded', { section: 'billing', data: {}, hasError: true })

        await peerings.load()

        expect(peerings.statistics.value).toEqual({ group_count: 4 })
        expect(peerings.hasError.value).toBe(false)
        expect(billing.statistics.value).toEqual({})
        expect(billing.hasError.value).toBe(true)
    })
})
