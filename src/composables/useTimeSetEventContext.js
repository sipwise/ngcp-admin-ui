import { useDataContext } from 'src/composables/useDataContext'
import { toValue } from 'vue'

export function useTimeSetEventContext ({ timeSetId, eventId }) {
    const { object: event, loading, load, reload } = useDataContext({
        resourceObjectId: 'timeSetEventContext',
        resource: () => `v2/time-sets/${toValue(timeSetId)}/events`,
        resourceId: eventId
    })

    return { event, loading, load, reload }
}
