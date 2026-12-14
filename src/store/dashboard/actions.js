import { apiGet } from 'src/api/ngcpAPI'

async function fetchStatisticsSection (commit, section, loadedMutation) {
    try {
        const res = await apiGet({
            path: 'v2/statistics',
            config: {
                params: { sections: section }
            }
        })
        const data = res?.data?.[section]
        commit(loadedMutation, { data: data ?? {}, hasError: !data })
    } catch (error) {
        commit(loadedMutation, { data: {}, hasError: true })
        throw error
    }
}

export async function fetchSysStatCardInfo ({ commit }) {
    commit('resetSysStatCardInfo')
    await fetchStatisticsSection(commit, 'system', 'sysStatCardInfoLoaded')
}

export async function fetchBillingCardInfo ({ commit }) {
    commit('resetBillingCardInfo')
    await fetchStatisticsSection(commit, 'billing', 'billingCardInfoLoaded')
}

export async function fetchPeeringCardInfo ({ commit }) {
    commit('resetPeeringCardInfo')
    await fetchStatisticsSection(commit, 'peerings', 'peeringCardInfoLoaded')
}

export async function fetchResellerCardInfo ({ commit }) {
    commit('resetResellersCardInfo')
    await fetchStatisticsSection(commit, 'resellers', 'resellersCardInfoLoaded')
}

export async function fetchCustomerCardInfo ({ commit }) {
    commit('resetCustomerCardInfo')
    await fetchStatisticsSection(commit, 'customers', 'customerCardInfoLoaded')
}
