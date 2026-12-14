import { i18n } from 'boot/i18n'
import { DIRECTION_INBOUND, DIRECTION_OUTBOUND } from 'src/helpers/peering-overview'

const $p = {
    operation: 'read',
    resource: 'tool.peeringoverview'
}

export default [
    {
        name: 'peeringOverviewList',
        path: '/peeringoverview',
        redirect: { name: 'peeringOverviewOutbound' },
        meta: {
            $p,
            get label () {
                return i18n.global.t('Peering Overview')
            },
            icon: 'fas fa-binoculars',
            root: true
        }
    },
    {
        name: 'peeringOverviewOutbound',
        path: '/peeringoverview/outbound',
        component: () => import('pages/peering-overview/AuiPeeringOverviewList'),
        props: { direction: DIRECTION_OUTBOUND },
        meta: {
            $p,
            get label () {
                return i18n.global.t('Outbound Rules')
            },
            icon: 'fas fa-sign-out-alt',
            parentPath: 'peeringOverviewList'
        }
    },
    {
        name: 'peeringOverviewInbound',
        path: '/peeringoverview/inbound',
        component: () => import('pages/peering-overview/AuiPeeringOverviewList'),
        props: { direction: DIRECTION_INBOUND },
        meta: {
            $p,
            get label () {
                return i18n.global.t('Inbound Rules')
            },
            icon: 'fas fa-sign-in-alt',
            parentPath: 'peeringOverviewList'
        }
    },
    {
        name: 'peeringOverviewCatchAll',
        path: '/peeringoverview/:pathMatch(.*)',
        redirect: { name: 'peeringOverviewList' }
    }
]
