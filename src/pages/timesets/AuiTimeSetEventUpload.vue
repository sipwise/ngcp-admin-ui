<template>
    <aui-base-sub-context>
        <aui-upload-csv
            :loading="loading"
            :label="$t('iCalendar file')"
            :purge-label="$t('Delete the existing events first')"
            allowed-file-types=".ics,text/calendar"
            @submit="upload"
        >
            <template
                #actions="{ hasInvalidData, submit }"
            >
                <aui-form-actions-creation
                    :loading="loading"
                    :has-invalid-data="hasInvalidData"
                    @submit="submit"
                />
            </template>
        </aui-upload-csv>
    </aui-base-sub-context>
</template>

<script setup>
import AuiFormActionsCreation from 'components/AuiFormActionsCreation'
import AuiUploadCsv from 'components/edit-forms/AuiUploadCsv'
import AuiBaseSubContext from 'pages/AuiBaseSubContext'
import { useTimeSetEvents } from 'src/composables/useTimeSetEvents'
import { showGlobalSuccessMessage } from 'src/helpers/ui'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

defineOptions({ name: 'AuiTimeSetEventUpload' })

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
const { loading, uploadEvents } = useTimeSetEvents()

async function upload ({ file, purge_existing: purgeExisting }) {
    await uploadEvents({
        timeSetId: route.params[props.timeSetIdParam],
        file,
        purgeExisting
    })
    const message = t('Events uploaded successfully')
    showGlobalSuccessMessage(message)
    await router.push({ name: props.eventsRouteName })
}
</script>
