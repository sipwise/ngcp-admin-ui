<template>
    <aui-base-edit-context>
        <aui-time-set-event-form
            v-if="event"
            :initial-form-data="event"
            :loading="loading"
            @submit="update"
        >
            <template
                #actions="{ loading: formLoading, hasInvalidData, hasUnsavedData, reset, submit }"
            >
                <aui-form-actions-update
                    :loading="formLoading"
                    :has-unsaved-data="hasUnsavedData"
                    :has-invalid-data="hasInvalidData"
                    @reset="reset"
                    @submit="submit"
                />
            </template>
        </aui-time-set-event-form>
    </aui-base-edit-context>
</template>

<script setup>
import AuiFormActionsUpdate from 'components/AuiFormActionsUpdate'
import AuiTimeSetEventForm from 'components/edit-forms/AuiTimeSetEventForm'
import AuiBaseEditContext from 'pages/AuiBaseEditContext'
import { useTimeSetEventContext } from 'src/composables/useTimeSetEventContext'
import { useTimeSetEvents } from 'src/composables/useTimeSetEvents'
import { toTimeSetEventPayload } from 'src/helpers/time-set-events'
import { showGlobalSuccessMessage } from 'src/helpers/ui'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

defineOptions({ name: 'AuiTimeSetEventEdit' })

const props = defineProps({
    timeSetIdParam: {
        type: String,
        required: true
    }
})

const { t } = useI18n()
const route = useRoute()

const timeSetId = () => route.params[props.timeSetIdParam]
const eventId = () => route.params.eventId

const { event, reload } = useTimeSetEventContext({ timeSetId, eventId })
const { loading, updateEvent } = useTimeSetEvents()

async function update (data) {
    await updateEvent({
        timeSetId: timeSetId(),
        eventId: eventId(),
        data: toTimeSetEventPayload(data)
    })
    await reload()
    const message = t('Event saved successfully')
    showGlobalSuccessMessage(message)
}
</script>
