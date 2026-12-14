import { useWait } from 'src/composables/useWait'
import { computed } from 'vue'
import { useStore } from 'vuex'

export function useDashboardStatistics (section) {
    const store = useStore()
    const { is, waitFor } = useWait()
    const waiter = `dashboard-statistics-${section}`

    const statistics = computed(() => store.state.dashboard.statistics[section] ?? {})
    const hasError = computed(() => store.state.dashboard.statisticsHasError[section] ?? false)
    const loading = is(waiter)

    function load () {
        return waitFor(waiter, () => store.dispatch('dashboard/fetchStatistics', section))
    }

    return { statistics, hasError, loading, load }
}
