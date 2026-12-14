<template>
    <aui-dashboard-card
        :title="$t('Billing')"
        :count="billingProfileCount"
        :count-title="$t('Billing Profile | Billing Profiles', Number(billingProfileCount || 0))"
        :button-title="$t('Configure')"
        :button-route-to="{ name: 'billingProfileList' }"
        :items-list="billingItems"
        :loading="loading"
        :error="hasError"
    />
</template>

<script setup>
import AuiDashboardCard from 'components/dashboard/AuiDashboardCard'
import { aclCan } from 'src/acl'
import { useDashboardStatistics } from 'src/composables/useDashboardStatistics'
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'AuiBillingCard' })

const props = defineProps({
    iconsDefaultColor: {
        type: String,
        required: true
    }
})

const { t } = useI18n()
const { statistics: billing, hasError, loading, load } = useDashboardStatistics('billing')

const billingProfileCount = computed(() => billing.value.billing_profile_count)

function formatAmount (value) {
    return (hasError.value && value === undefined) ? null : Number(value || 0).toFixed(2)
}

const billingItems = computed(() => [
    {
        acl: 'page.dashboard.card.billing.peeringCosts',
        icon: { name: 'fas fa-money-check-alt', color: props.iconsDefaultColor },
        title: t('Peering Costs'),
        value: formatAmount(billing.value.peering_costs)
    },
    {
        acl: 'page.dashboard.card.billing.resellerRevenue',
        icon: { name: 'fas fa-dollar-sign', color: props.iconsDefaultColor },
        title: t('Reseller Revenue'),
        value: formatAmount(billing.value.reseller_charges)
    },
    {
        acl: 'page.dashboard.card.billing.resellerCost',
        icon: { name: 'fas fa-money-check-alt', color: props.iconsDefaultColor },
        title: t('Reseller Cost'),
        value: formatAmount(billing.value.reseller_charges)
    },
    {
        acl: 'page.dashboard.card.billing.customerRevenue',
        icon: { name: 'fas fa-dollar-sign', color: props.iconsDefaultColor },
        title: t('Customer Revenue'),
        value: formatAmount(billing.value.customer_charges)
    }
].filter((item) => aclCan('read', item.acl)))

onMounted(load)
</script>
