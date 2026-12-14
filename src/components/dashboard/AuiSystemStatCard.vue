<template>
    <aui-dashboard-card
        :title="$t('System Status')"
        :button-title="$t('View Statistics')"
        :button-route-to="{ name: 'systemStatistics' }"
        :items-list="sysStatItems"
        :loading="$wait.is('loading-sysStatCardInfo')"
        :error="sysStatCardInfoHasError"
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

<script>
import AuiDashboardCard from 'components/dashboard/AuiDashboardCard'
import AuiErrorsListDialog from 'components/dialog/AuiErrorsListDialog'
import { mapWaitingActions } from 'vue-wait'
import { mapState } from 'vuex'
export default {
    name: 'AuiSystemStatCard',
    components: { AuiDashboardCard },
    props: {
        iconsDefaultColor: {
            type: String,
            required: true
        }
    },
    computed: {
        ...mapState('dashboard', [
            'sysStatCardInfo',
            'sysStatCardInfoHasError'
        ]),
        sysStatColor () {
            const undefinedStateColor = this.iconsDefaultColor
            const apiToColorMap = {
                errors: 'negative',
                warnings: 'warning',
                ok: 'positive'
            }
            return apiToColorMap[this.sysStatCardInfo?.status] || undefinedStateColor
        },
        sysStatBtnIcon () {
            const undefinedStateIcon = { name: 'fas fa-question', color: this.iconsDefaultColor }
            const apiToBtnIconMap = {
                errors: { name: 'fas fa-exclamation-triangle', color: 'negative' },
                warnings: { name: 'fas fa-exclamation-triangle', color: 'warning' },
                ok: { name: 'far fa-check-circle', color: this.iconsDefaultColor }
            }
            return apiToBtnIconMap[this.sysStatCardInfo?.status] || undefinedStateIcon
        },
        sysStatText () {
            const apiStateToTextMap = {
                errors: this.$t('Errors'),
                warnings: this.$t('Warnings'),
                ok: this.$t('No issues')
            }
            return apiStateToTextMap[this.sysStatCardInfo?.status] || null
        },
        sysStatItems () {
            const statusIcon = this.sysStatBtnIcon
            const getClassIfLongValue = (value, className = 'aui-status-long-value') => (String(value).length > 12) ? className : undefined
            const emergencyModeDomains = this.sysStatCardInfo?.emergency_mode_domains
            const emergencyModeValue = (Number(emergencyModeDomains || 0) > 0) ? this.$t('Emergency Mode') : this.$t('Ok')
            const applicationsValue =
                (emergencyModeDomains === undefined || emergencyModeDomains === null)
                    ? emergencyModeDomains
                    : emergencyModeValue

            const showErrorsPopup = this.sysStatCardInfo?.problems?.length > 0
            return [
                {
                    icon: statusIcon,
                    clickable: showErrorsPopup,
                    action: this.showErrors,
                    title: this.$t('Status'),
                    value: this.sysStatText
                },
                {
                    icon: { name: 'fas fa-cogs', color: this.iconsDefaultColor },
                    title: this.$t('Applications'),
                    valueClass: getClassIfLongValue(applicationsValue),
                    value: applicationsValue
                }
            ]
        }
    },
    async mounted () {
        await this.fetchSysStatCardInfo()
    },
    methods: {
        ...mapWaitingActions('dashboard', {
            fetchSysStatCardInfo: 'loading-sysStatCardInfo'
        }),
        showErrors () {
            const problemsByType = {}
            for (const problem of this.sysStatCardInfo?.problems || []) {
                problemsByType[problem.type] ??= []
                problemsByType[problem.type].push(problem)
            }
            this.$q.dialog({
                component: AuiErrorsListDialog,
                componentProps: {
                    title: this.$t('System errors'),
                    items: problemsByType
                }
            })
        }
    }
}
</script>

<style lang="sass" rel="stylesheet/sass" scoped>
.aui-dashboard-card
    :deep(.aui-status-long-value)
        padding-top: 35px
</style>
