<template>
    <aui-base-list-page
        @refresh="refresh"
    >
        <aui-data-table
            ref="dataTable"
            table-id="contracts"
            row-key="id"
            resource="contracts"
            resource-base-path="contract"
            resource-type="api"
            :resource-default-filters="{
                status: 'active,locked,pending',
                order_by: 'id', order_by_direction: 'asc'
            }"
            :resource-singular="$t('Contract')"
            :title="$t('Contracts')"
            :columns="columns"
            :searchable="true"
            :clear-filter-on-change="true"
            resource-search-field="contact_email"
            resource-search-wildcard="suffix"
            :search-criteria-config="[
                {
                    criteria: 'contact_email',
                    label: $t('Contact Email'),
                    component: 'input',
                    wildcard: 'suffix'
                },
                {
                    criteria: 'external_id',
                    label: $t('External #'),
                    component: 'input',
                    wildcard: 'suffix'
                },
                {
                    criteria: 'type',
                    label: $t('Product'),
                    component: 'select',
                    options: productOptions,
                    wildcard: false
                },
                {
                    criteria: 'billing_profile_name',
                    label: $t('Billing Profile'),
                    component: 'input',
                    wildcard: 'suffix'
                },
                {
                    criteria: 'status',
                    label: $t('Status'),
                    component: 'select',
                    options: statusFilterOptions,
                    wildcard: false
                },
                {
                    criteria: 'id',
                    label: $t('ID'),
                    component: 'input',
                    wildcard: false
                }
            ]"
            :editable="true"
            :addable="true"
            :add-action-routes="[
                { name: 'contractCreatePeering'},
                { name: 'contractCreateReseller'}
            ]"
            :deletable="true"
            :deletion-label="terminationLabel"
            :deletion-title="terminationTitle"
            :deletion-text="terminationText"
            deletion-subject="id"
            deletion-action="dataTable/deleteResourceByTerminatedStatus"
            :show-header="false"
            :row-actions="rowActions"
        />
    </aui-base-list-page>
</template>

<script>
import AuiDataTable from 'components/AuiDataTable'
import AuiBaseListPage from 'pages/AuiBaseListPage'
import {
    getProductLabel,
    getProductOptions
} from 'src/helpers/products'
import dataTable from 'src/mixins/data-table'
import { mapState } from 'vuex'
export default {
    name: 'AuiContractList',
    components: {
        AuiBaseListPage,
        AuiDataTable
    },
    mixins: [
        dataTable
    ],
    data () {
        return {
            selectedRows: []
        }
    },
    computed: {
        ...mapState('contracts', [
            'statusOptions'
        ]),
        statusFilterOptions () {
            return this.statusOptions.filter((option) => option.value !== 'terminated')
        },
        productOptions () {
            return getProductOptions(['sippeering', 'pstnpeering', 'reseller'])
        },
        columns () {
            return [
                {
                    name: 'id',
                    label: this.$t('Id'),
                    field: 'id',
                    sortable: true,
                    align: 'left'
                },
                {
                    name: 'external_id',
                    label: this.$t('External #'),
                    field: 'external_id',
                    sortable: true,
                    editable: true,
                    component: 'input',
                    align: 'left'
                },
                {
                    name: 'contact_email',
                    label: this.$t('Contact Email'),
                    field: 'contact_id_expand.email',
                    expand: 'contact_id',
                    sortable: true,
                    align: 'left',
                    editable: true,
                    component: 'select-lazy',
                    componentIcon: 'fas fa-envelope',
                    componentField: 'contact_id',
                    componentOptionsGetter: 'contracts/filteredSystemContactsAsOptions',
                    componentOptionsAction: 'contracts/filterSystemContacts'
                },
                {
                    // API v1 can't order by type; product ids follow the product name order
                    name: 'product_id',
                    label: this.$t('Product'),
                    field: 'type',
                    formatter: ({ value }) => getProductLabel(value),
                    sortable: true,
                    align: 'left'
                },
                {
                    name: 'billing_profile_name',
                    label: this.$t('Billing Profile'),
                    field: 'billing_profile_id_expand.name',
                    expand: 'billing_profile_id',
                    sortable: true,
                    align: 'left'
                },
                {
                    name: 'status',
                    label: this.$t('Status'),
                    field: 'status',
                    sortable: true,
                    align: 'left',
                    editable: true,
                    component: 'select',
                    componentOptions: this.statusOptions
                }
            ]
        }
    },
    methods: {
        rowActions () {
            return [
                'contractEdit',
                'contractJournal'
            ]
        }
    }
}
</script>
