<template>
    <aui-dashboard-card
        :title="$t('Peerings')"
        :count="peeringCount"
        :count-title="$t('Peering Group | Peering Groups', Number(peeringCount || 0))"
        :button-title="$t('Configure')"
        :button-route-to="{ name: 'peeringGroupList' }"
        :items-list="peeringItems"
        :loading="$wait.is('loading-peeringCardInfo')"
        :error="peeringCardInfoHasError"
    />
</template>

<script>
import AuiDashboardCard from 'components/dashboard/AuiDashboardCard'
import { mapWaitingActions } from 'vue-wait'
import { mapState } from 'vuex'
export default {
    name: 'AuiPeeringCard',
    components: { AuiDashboardCard },
    props: {
        iconsDefaultColor: {
            type: String,
            required: true
        }
    },
    computed: {
        ...mapState('dashboard', [
            'peeringCardInfo',
            'peeringCardInfoHasError'
        ]),
        peeringCount () {
            return this.peeringCardInfo?.group_count
        },
        peeringItems () {
            return [
                {
                    icon: { name: 'fas fa-server', color: this.iconsDefaultColor },
                    title: this.$t('Peering Server | Peering Servers', Number(this.peeringCardInfo?.server_count || 0)),
                    value: this.peeringCardInfo?.server_count
                },
                {
                    icon: { name: 'fas fa-exchange-alt', color: this.iconsDefaultColor },
                    title: this.$t('Peering Rule | Peering Rules', Number(this.peeringCardInfo?.rule_count || 0)),
                    value: this.peeringCardInfo?.rule_count
                }
            ]
        }
    },
    async mounted () {
        await this.fetchPeeringCardInfo()
    },
    methods: {
        ...mapWaitingActions('dashboard', {
            fetchPeeringCardInfo: 'loading-peeringCardInfo'
        })
    }
}
</script>
