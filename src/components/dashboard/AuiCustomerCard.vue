<template>
    <aui-dashboard-card
        :title="$t('Customers')"
        :count="customers.customer_count"
        :count-title="$t('Customer | Customers', Number(customers.customer_count || 0))"
        :button-title="$t('Configure')"
        :button-route-to="{ name: 'customerList' }"
        :items-list="customerItems"
        :loading="loading"
        :error="hasError"
    />
</template>

<script setup>
import AuiDashboardCard from 'components/dashboard/AuiDashboardCard'
import { useDashboardStatistics } from 'src/composables/useDashboardStatistics'
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'AuiCustomerCard' })

const props = defineProps({
    iconsDefaultColor: {
        type: String,
        required: true
    }
})

const { t } = useI18n()
const { statistics: customers, hasError, loading, load } = useDashboardStatistics('customers')

const customerItems = computed(() => [
    {
        icon: { name: 'fas fa-address-card', color: props.iconsDefaultColor },
        title: t('Contact | Contacts', Number(customers.value.contact_count || 0)),
        value: customers.value.contact_count
    },
    {
        icon: { name: 'fas fa-user', color: props.iconsDefaultColor },
        title: t('Subscriber | Subscribers', Number(customers.value.subscriber_count || 0)),
        value: customers.value.subscriber_count
    }
])

onMounted(load)
</script>
