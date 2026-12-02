<template>
    <aui-base-sub-context>
        <aui-data-table
            v-if="resourceObject"
            table-id="timesets"
            row-key="id"
            resource="timesets"
            resource-path="time-sets"
            :use-api-v2="true"
            resource-search-field="name"
            :resource-search-wildcard="true"
            :resource-default-filters="{ reseller_id: resourceObject.id }"
            resource-type="api"
            :resource-singular="$t('Time Set')"
            title=""
            :columns="columns"
            :searchable="true"
            :editable="true"
            :addable="true"
            :add-action-routes="[{ name: 'resellerDetailsTimeSetCreation' }]"
            :deletable="true"
            deletion-subject="name"
            :row-menu-route-intercept="rowActionRouteIntercept"
            :show-header="false"
            :show-more-menu="true"
            :row-actions="rowActions"
            :search-criteria-config="[
                {
                    criteria: 'name',
                    label: $t('Name'),
                    component: 'input'
                }
            ]"
        />
    </aui-base-sub-context>
</template>

<script>
import AuiDataTable from 'components/AuiDataTable'
import AuiBaseSubContext from 'pages/AuiBaseSubContext'
import { mapActions, mapState } from 'vuex'
export default {
    name: 'AuiResellerDetailsTimeSets',
    components: { AuiBaseSubContext, AuiDataTable },
    data () {
        return {
        }
    },
    computed: {
        ...mapState('page', [
            'resourceObject'
        ]),
        columns () {
            return [
                {
                    name: 'id',
                    label: this.$t('Id'),
                    field: 'id',
                    sortable: true,
                    align: 'center'
                },
                {
                    name: 'name',
                    label: this.$t('Name'),
                    field: 'name',
                    sortable: true,
                    align: 'left'
                }
            ]
        }
    },
    methods: {
        ...mapActions('timeSets', [
            'downloadTimeSet'
        ]),
        rowActionRouteIntercept ({ route, row }) {
            if (['resellerDetailsTimeSetEdit', 'resellerDetailsTimeSetEvents'].includes(route?.name)) {
                route.params.timeSetId = row.id
            }
            const resellerId = this.resourceObject.id
            route.params.id = resellerId
            return route
        },
        rowActions ({ row }) {
            return [
                'resellerDetailsTimeSetEdit',
                'resellerDetailsTimeSetEvents',
                {
                    id: 'resellerDetailsTimeSetDownload',
                    color: 'primary',
                    icon: 'fas fa-download',
                    label: this.$t('Download'),
                    visible: this.$aclCan('read', 'entity.timesets'),
                    click: () => {
                        this.downloadTimeSet(row.id)
                    }
                }
            ]
        }
    }
}
</script>
