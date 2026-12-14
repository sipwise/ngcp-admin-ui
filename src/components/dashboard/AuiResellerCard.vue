<template>
    <aui-dashboard-card
        :title="$t('Resellers')"
        :count="resellers.reseller_count"
        :count-title="$t('Reseller | Resellers', Number(resellers.reseller_count || 0))"
        :button-title="$t('Configure')"
        :button-route-to="{ name: 'resellerList' }"
        :items-list="resellerItems"
        :loading="loading"
        :error="hasError"
    />
</template>

<script setup>
import AuiDashboardCard from 'components/dashboard/AuiDashboardCard'
import { useDashboardStatistics } from 'src/composables/useDashboardStatistics'
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'AuiResellerCard' })

const props = defineProps({
    iconsDefaultColor: {
        type: String,
        required: true
    }
})

const { t } = useI18n()
const { statistics: resellers, hasError, loading, load } = useDashboardStatistics('resellers')

const resellerItems = computed(() => [
    {
        icon: { name: 'fas fa-network-wired', color: props.iconsDefaultColor },
        title: t('Domain | Domains', Number(resellers.value.domain_count || 0)),
        value: resellers.value.domain_count
    },
    {
        icon: { name: 'fas fa-user-tie', color: props.iconsDefaultColor },
        title: t('Customer | Customers', Number(resellers.value.customer_count || 0)),
        value: resellers.value.customer_count
    },
    {
        icon: { name: 'fas fa-user', color: props.iconsDefaultColor },
        title: t('Subscriber | Subscribers', Number(resellers.value.subscriber_count || 0)),
        value: resellers.value.subscriber_count
    }
])

onMounted(load)
</script>
