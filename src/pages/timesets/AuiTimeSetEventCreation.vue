<template>
    <aui-base-add-context>
        <aui-time-set-event-form
            :loading="loading"
            @submit="create"
        >
            <template
                #actions="{ loading: formLoading, hasInvalidData, submit }"
            >
                <aui-form-actions-creation
                    :loading="formLoading"
                    :has-invalid-data="hasInvalidData"
                    @submit="submit"
                />
            </template>
        </aui-time-set-event-form>
    </aui-base-add-context>
</template>

<script setup>
import AuiFormActionsCreation from 'components/AuiFormActionsCreation'
import AuiTimeSetEventForm from 'components/edit-forms/AuiTimeSetEventForm'
import AuiBaseAddContext from 'pages/AuiBaseAddContext'
import { useTimeSetEvents } from 'src/composables/useTimeSetEvents'
import { toTimeSetEventPayload } from 'src/helpers/time-set-events'
import { showGlobalSuccessMessage } from 'src/helpers/ui'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

defineOptions({ name: 'AuiTimeSetEventCreation' })

const props = defineProps({
    timeSetIdParam: {
        type: String,
        required: true
    },
    eventsRouteName: {
        type: String,
        required: true
    }
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { loading, createEvent } = useTimeSetEvents()

async function create (data) {
    await createEvent({
        timeSetId: route.params[props.timeSetIdParam],
        data: toTimeSetEventPayload(data)
    })
    const message = t('Event created successfully')
    showGlobalSuccessMessage(message)
    await router.push({ name: props.eventsRouteName })
}
</script>
