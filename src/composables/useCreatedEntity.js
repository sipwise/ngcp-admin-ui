import { useStore } from 'vuex'

export function useCreatedEntity () {
    const store = useStore()

    /**
     * Entity created in a nested form opened from the create button of `field`, or null.
     * Use it as a fallback for the initial option of the select, which cannot list the new
     * entity yet.
     */
    function createdEntityFor (field) {
        return store.state.creationSession?.currentCreatedEntities?.[field] ?? null
    }

    return { createdEntityFor }
}
