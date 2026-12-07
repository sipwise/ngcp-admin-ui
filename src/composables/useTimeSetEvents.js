import { useWait } from 'src/composables/useWait'
import { WAIT_PAGE } from 'src/constants'
import { computed } from 'vue'
import { useStore } from 'vuex'

export function useTimeSetEvents () {
    const store = useStore()
    const { waitFor, is } = useWait()

    const loading = computed(() => is(WAIT_PAGE).value)

    function dispatchWaiting (action, payload) {
        return waitFor(WAIT_PAGE, () => store.dispatch(`timeSets/${action}`, payload))
    }

    const createEvent = (payload) => dispatchWaiting('createTimeSetEvent', payload)
    const updateEvent = (payload) => dispatchWaiting('updateTimeSetEvent', payload)
    const uploadEvents = (payload) => dispatchWaiting('uploadTimeSetEvents', payload)
    const downloadCalendar = (timeSetId) => dispatchWaiting('downloadTimeSet', timeSetId)

    return {
        loading,
        createEvent,
        updateEvent,
        uploadEvents,
        downloadCalendar
    }
}
