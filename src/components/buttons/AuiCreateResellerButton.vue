<template>
    <aui-create-button
        :to="{ name: 'resellerCreation' }"
        :field="field"
        :form-data="formData"
        :label="$t('Create Reseller')"
    />
</template>

<script setup>
import AuiCreateButton from 'components/buttons/AuiCreateButton'

defineOptions({ name: 'AuiCreateResellerButton' })

defineProps({
    field: {
        type: String,
        default: 'reseller_id'
    },
    formData: {
        type: Object,
        default: undefined
    }
})
</script>
