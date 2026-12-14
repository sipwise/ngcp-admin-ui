import { useWait } from 'src/composables/useWait'
import { WAIT_PAGE } from 'src/constants'
import { computed } from 'vue'
import { useStore } from 'vuex'

export function usePeeringOverview () {
    const store = useStore()
    const { waitFor, is } = useWait()

    const loading = computed(() => is(WAIT_PAGE).value)

    function downloadCsv (payload) {
        return waitFor(WAIT_PAGE, () => store.dispatch('peering/downloadOverviewCsv', payload))
    }

    return {
        loading,
        downloadCsv
    }
}
