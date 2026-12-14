<template>
    <q-page
        class="q-pa-md row justify-center"
    >
        <aui-system-stat-card
            v-if="$aclCan('read', 'page.dashboard.card.systemstat') && isSystemStatAvailable"
            :icons-default-color="iconsDefaultColor"
        />
        <aui-customer-card
            v-if="$aclCan('read', 'page.dashboard.card.customer')"
            :icons-default-color="iconsDefaultColor"
        />
        <aui-billing-card
            v-if="$aclCan('read', 'page.dashboard.card.billing.$hasChildTrue')"
            :icons-default-color="iconsDefaultColor"
        />
        <aui-peering-card
            v-if="$aclCan('read', 'page.dashboard.card.peering')"
            :icons-default-color="iconsDefaultColor"
        />
        <aui-reseller-card
            v-if="$aclCan('read', 'page.dashboard.card.reseller')"
            :icons-default-color="iconsDefaultColor"
        />
    </q-page>
</template>

<script setup>
import AuiBillingCard from 'components/dashboard/AuiBillingCard'
import AuiCustomerCard from 'components/dashboard/AuiCustomerCard'
import AuiPeeringCard from 'components/dashboard/AuiPeeringCard'
import AuiResellerCard from 'components/dashboard/AuiResellerCard'
import AuiSystemStatCard from 'components/dashboard/AuiSystemStatCard'
import { useUser } from 'src/composables/useUser'
import { computed } from 'vue'

defineOptions({ name: 'AuiDashboardPage' })

const iconsDefaultColor = 'grey-6'

const { platformInfo } = useUser()
const isSystemStatAvailable = computed(() => ['sppro', 'carrier'].includes(platformInfo.value?.type))
</script>
