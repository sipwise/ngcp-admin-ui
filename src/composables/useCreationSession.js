import { computed, getCurrentInstance } from 'vue'
import { useStore } from 'vuex'

/** Only wraps `$auiGoToPrevForm` and the `previousForm`
 * getter for `<script setup>`: keep it logic-free. */
export function useCreationSession () {
    const store = useStore()
    const { globalProperties } = getCurrentInstance().appContext.config

    const hasPreviousForm = computed(() => !!store.getters['creationSession/previousForm'])

    function goToPrevForm (entity) {
        return globalProperties.$auiGoToPrevForm(entity)
    }

    return { hasPreviousForm, goToPrevForm }
}
