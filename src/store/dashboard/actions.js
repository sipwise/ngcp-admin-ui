import { apiGet } from 'src/api/ngcpAPI'

export async function fetchStatistics ({ commit }, section) {
    commit('resetStatistics', section)
    try {
        const res = await apiGet({
            path: 'v2/statistics',
            config: {
                params: { sections: section }
            }
        })
        const data = res?.data?.[section]
        commit('statisticsLoaded', { section, data: data ?? {}, hasError: !data })
    } catch (error) {
        commit('statisticsLoaded', { section, data: {}, hasError: true })
        throw error
    }
}
