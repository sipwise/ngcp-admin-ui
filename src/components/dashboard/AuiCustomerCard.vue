<template>
    <aui-dashboard-card
        :title="$t('Customers')"
        :count="customersCount"
        :count-title="$t('Customer | Customers', Number(customersCount || 0))"
        :button-title="$t('Configure')"
        :button-route-to="{ name: 'customerList' }"
        :items-list="customerItems"
        :loading="$wait.is('loading-customerCardInfo')"
        :error="customerCardInfoHasError"
    />
</template>

<script>
import AuiDashboardCard from 'components/dashboard/AuiDashboardCard'
import { mapWaitingActions } from 'vue-wait'
import { mapState } from 'vuex'
export default {
    name: 'AuiCustomerCard',
    components: { AuiDashboardCard },
    props: {
        iconsDefaultColor: {
            type: String,
            required: true
        }
    },
    computed: {
        ...mapState('dashboard', [
            'customerCardInfo',
            'customerCardInfoHasError'
        ]),
        customersCount () {
            return this.customerCardInfo?.customer_count
        },
        customerItems () {
            return [
                {
                    icon: { name: 'fas fa-address-card', color: this.iconsDefaultColor },
                    title: this.$t('Contact | Contacts', Number(this.customerCardInfo?.contact_count || 0)),
                    value: this.customerCardInfo?.contact_count
                },
                {
                    icon: { name: 'fas fa-user', color: this.iconsDefaultColor },
                    title: this.$t('Subscriber | Subscribers', Number(this.customerCardInfo?.subscriber_count || 0)),
                    value: this.customerCardInfo?.subscriber_count
                }
            ]
        }
    },
    async mounted () {
        await this.fetchCustomerCardInfo()
    },
    methods: {
        ...mapWaitingActions('dashboard', {
            fetchCustomerCardInfo: 'loading-customerCardInfo'
        })
    }
}
</script>
