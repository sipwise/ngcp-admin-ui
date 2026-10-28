<template>
    <q-btn
        v-if="$routeMeta.$aclCan(to)"
        size="sm"
        color="primary"
        unelevated
        outline
        icon="add"
        :label="$attrs.label || $t('Create')"
        data-cy="aui-create-button"
        @click="goTo"
    />
</template>

<script>
export default {
    name: 'AuiCreateButton',
    props: {
        to: {
            type: Object,
            required: true
        },
        formData: {
            type: Object,
            default: undefined
        },
        field: {
            type: String,
            default: undefined
        }
    },
    methods: {
        async goTo () {
            const toPath = this.$router.resolve(this.to).path
            await this.$auiGoToNextForm({
                fromPath: this.$route.path,
                toPath,
                formData: this.formData,
                field: this.field
            })
        }
    }
}
</script>
