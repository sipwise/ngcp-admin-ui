<template>
    <aui-base-list-page
        @refresh="refresh"
    >
        <aui-data-table
            ref="dataTable"
            :title="$t('Time Sets')"
            table-id="timesets"
            resource="timesets"
            resource-path="time-sets"
            :use-api-v2="true"
            resource-type="api"
            resource-search-field="name"
            :resource-search-wildcard="true"
            :resource-singular="$t('Time Set')"
            :show-header="false"
            :columns="columns"
            :addable="true"
            :editable="true"
            :deletable="true"
            :searchable="true"
            deletion-subject="name"
            :add-action-routes="[{ name: 'timeSetCreation' }]"
            :row-actions="rowActions"
            :search-criteria-config="[
                {
                    criteria: 'name',
                    label: $t('Name'),
                    component: 'input'
                }
            ]"
        />
    </aui-base-list-page>
</template>
<script>
import AuiDataTable from 'components/AuiDataTable'
import AuiBaseListPage from 'pages/AuiBaseListPage'
import dataTable from 'src/mixins/data-table'
import dataTableColumn from 'src/mixins/data-table-column'
import { mapGetters } from 'vuex'
export default {
    name: 'AuiTimeSetList',
    components: {
        AuiBaseListPage,
        AuiDataTable
    },
    mixins: [
        dataTable,
        dataTableColumn
    ],
    computed: {
        ...mapGetters('user', ['isReseller']),
        columns () {
            return [
                this.getIdColumn(),
                this.getExpandedResellerNameColumn(),
                this.getNameColumn()
            ].filter((column) => !this.isReseller || column.name !== 'reseller_name')
        }
    },
    methods: {
        rowActions () {
            return [
                'timeSetEdit',
                'timeSetEvents'
            ]
        }
    }
}
</script>
