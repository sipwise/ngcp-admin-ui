<template>
    <aui-dashboard-card
        :title="$t('Peerings')"
        :count="peerings.group_count"
        :count-title="$t('Peering Group | Peering Groups', Number(peerings.group_count || 0))"
        :button-title="$t('Configure')"
        :button-route-to="{ name: 'peeringGroupList' }"
        :items-list="peeringItems"
        :loading="loading"
        :error="hasError"
    />
</template>

<script setup>
import AuiDashboardCard from 'components/dashboard/AuiDashboardCard'
import { useDashboardStatistics } from 'src/composables/useDashboardStatistics'
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'AuiPeeringCard' })

const props = defineProps({
    iconsDefaultColor: {
        type: String,
        required: true
    }
})

const { t } = useI18n()
const { statistics: peerings, hasError, loading, load } = useDashboardStatistics('peerings')

const peeringItems = computed(() => [
    {
        icon: { name: 'fas fa-server', color: props.iconsDefaultColor },
        title: t('Peering Server | Peering Servers', Number(peerings.value.server_count || 0)),
        value: peerings.value.server_count
    },
    {
        icon: { name: 'fas fa-exchange-alt', color: props.iconsDefaultColor },
        title: t('Peering Rule | Peering Rules', Number(peerings.value.rule_count || 0)),
        value: peerings.value.rule_count
    }
])

onMounted(load)
</script>
