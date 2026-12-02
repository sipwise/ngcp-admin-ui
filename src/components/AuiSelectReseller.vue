<template>
    <aui-select-lazy
        icon="fas fa-users"
        :label="$t('Reseller')"
        data-cy="aui-select-reseller"
        clearable
        store-getter="resellers/filteredResellerOptions"
        store-action="resellers/filterResellers"
        :load-initially="false"
        :initial-option="initialOption ?? createdResellerOption"
        v-bind="$attrs"
    >
        <template
            v-for="(_, slotName) of $slots"
            #[slotName]="scope"
        >
            <slot
                :name="slotName"
                v-bind="scope"
            />
        </template>
    </aui-select-lazy>
</template>

<script setup>
import AuiSelectLazy from 'components/input/AuiSelectLazy'
import { useCreatedEntity } from 'src/composables/useCreatedEntity'
import { computed } from 'vue'

defineOptions({ name: 'AuiSelectReseller' })

defineProps({
    initialOption: {
        type: Object,
        default: null
    }
})

const { createdEntityFor } = useCreatedEntity()

const createdResellerOption = computed(() => {
    const reseller = createdEntityFor('reseller_id')
    return reseller
        ? { label: reseller.name, value: reseller.id }
        : null
})
</script>
