<template>
    <aui-dashboard-card
        :title="$t('System Status')"
        :button-title="$t('View Statistics')"
        :button-route-to="{ name: 'systemStatistics' }"
        :items-list="sysStatItems"
        :loading="loading"
        :error="hasError"
    >
        <template #counter>
            <q-icon
                name="fas fa-lightbulb"
                class="text-h2"
                :color="sysStatColor"
            />
        </template>
    </aui-dashboard-card>
</template>

<script setup>
import AuiDashboardCard from 'components/dashboard/AuiDashboardCard'
import AuiErrorsListDialog from 'components/dialog/AuiErrorsListDialog'
import { useQuasar } from 'quasar'
import { useDashboardStatistics } from 'src/composables/useDashboardStatistics'
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'AuiSystemStatCard' })

const props = defineProps({
    iconsDefaultColor: {
        type: String,
        required: true
    }
})

const $q = useQuasar()
const { t } = useI18n()
const { statistics: system, hasError, loading, load } = useDashboardStatistics('system')

const sysStatColor = computed(() => {
    const apiToColorMap = {
        errors: 'negative',
        warnings: 'warning',
        ok: 'positive'
    }
    return apiToColorMap[system.value.status] || props.iconsDefaultColor
})

const sysStatBtnIcon = computed(() => {
    const apiToBtnIconMap = {
        errors: { name: 'fas fa-exclamation-triangle', color: 'negative' },
        warnings: { name: 'fas fa-exclamation-triangle', color: 'warning' },
        ok: { name: 'far fa-check-circle', color: props.iconsDefaultColor }
    }
    return apiToBtnIconMap[system.value.status] || { name: 'fas fa-question', color: props.iconsDefaultColor }
})

const sysStatText = computed(() => {
    const apiStateToTextMap = {
        errors: t('Errors'),
        warnings: t('Warnings'),
        ok: t('No issues')
    }
    return apiStateToTextMap[system.value.status] || null
})

const applicationsValue = computed(() => {
    const emergencyModeDomains = system.value.emergency_mode_domains
    if (emergencyModeDomains === undefined || emergencyModeDomains === null) {
        return emergencyModeDomains
    }
    return (Number(emergencyModeDomains) > 0) ? t('Emergency Mode') : t('Ok')
})

const sysStatItems = computed(() => [
    {
        icon: sysStatBtnIcon.value,
        clickable: system.value.problems?.length > 0,
        action: showErrors,
        tooltip: t('Show problems'),
        title: t('Status'),
        value: sysStatText.value
    },
    {
        icon: { name: 'fas fa-cogs', color: props.iconsDefaultColor },
        title: t('Applications'),
        valueClass: (String(applicationsValue.value).length > 12) ? 'aui-status-long-value' : undefined,
        value: applicationsValue.value
    }
])

function showErrors () {
    // the dialog lists the problems grouped by type: { node: [...], cluster: [...] }
    const problemsByType = {}
    for (const problem of system.value.problems || []) {
        problemsByType[problem.type] ??= []
        problemsByType[problem.type].push(problem)
    }
    $q.dialog({
        component: AuiErrorsListDialog,
        componentProps: {
            title: t('System errors'),
            items: problemsByType
        }
    })
}

onMounted(load)
</script>

<style lang="sass" rel="stylesheet/sass" scoped>
.aui-dashboard-card
    :deep(.aui-status-long-value)
        padding-top: 35px
</style>
