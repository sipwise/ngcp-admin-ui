<template>
    <aui-base-list-page
        @refresh="refresh"
    >
        <q-layout
            view="hHh LpR fFf"
            container
            style="min-height: calc(100vh - 150px)"
        >
            <q-drawer
                behavior="desktop"
                side="left"
                :width="260"
                show-if-above
            >
                <aui-detail-page-menu
                    :menu-items="menuItems"
                />
            </q-drawer>
            <q-page-container>
                <aui-data-table
                    :key="direction"
                    ref="dataTable"
                    table-id="peeringoverview"
                    row-key="id"
                    :resource="config.aclResource"
                    resource-type="api"
                    :use-api-v2="true"
                    :resource-path="config.resourcePath"
                    :resource-singular="t('Peering Rule')"
                    :title="t('Peering Overview')"
                    :columns="columns"
                    :searchable="true"
                    :resource-search-field="config.searchCriteria[0]"
                    :resource-search-wildcard="true"
                    :search-criteria-config="searchCriteriaConfig"
                    :editable="false"
                    :addable="false"
                    :deletable="false"
                    :show-more-menu="canEditAny"
                    :row-actions="rowActions"
                    :show-header="false"
                >
                    <template
                        #list-actions
                    >
                        <q-btn-dropdown
                            data-cy="aui-peering-overview-columns"
                            icon="view_column"
                            :label="t('Columns')"
                            size="sm"
                            color="primary"
                            unelevated
                        >
                            <q-list
                                dense
                            >
                                <q-item
                                    v-for="column in allColumns"
                                    :key="column.name"
                                    tag="label"
                                >
                                    <q-item-section
                                        side
                                    >
                                        <q-checkbox
                                            :model-value="visibleColumns.includes(column.name)"
                                            dense
                                            @update:model-value="(value) => toggleColumn(column.name, value)"
                                        />
                                    </q-item-section>
                                    <q-item-section>
                                        <q-item-label>
                                            {{ column.label }}
                                        </q-item-label>
                                    </q-item-section>
                                </q-item>
                                <q-separator />
                                <q-item
                                    v-close-popup
                                    clickable
                                    @click="resetColumns"
                                >
                                    <q-item-section
                                        side
                                    >
                                        <q-icon
                                            name="restart_alt"
                                        />
                                    </q-item-section>
                                    <q-item-section>
                                        <q-item-label>
                                            {{ t('Reset') }}
                                        </q-item-label>
                                    </q-item-section>
                                </q-item>
                            </q-list>
                        </q-btn-dropdown>
                        <aui-list-action
                            icon="fas fa-download"
                            :label="t('Download CSV')"
                            data-cy="aui-peering-overview-download"
                            :disable="loading"
                            @click.stop="downloadOverviewCsv"
                        />
                    </template>
                </aui-data-table>
            </q-page-container>
        </q-layout>
    </aui-base-list-page>
</template>

<script setup>
import AuiDataTable from 'components/AuiDataTable'
import AuiDetailPageMenu from 'components/AuiDetailPageMenu'
import AuiListAction from 'components/AuiListAction'
import AuiBaseListPage from 'pages/AuiBaseListPage'
import { aclCanResource } from 'src/acl'
import { usePeeringOverview } from 'src/composables/usePeeringOverview'
import {
    DIRECTION_OUTBOUND,
    OVERVIEW_DIRECTIONS,
    buildOverviewCsvParams,
    loadVisibleColumns,
    saveVisibleColumns,
    transportLabel
} from 'src/helpers/peering-overview'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'AuiPeeringOverviewList' })

const props = defineProps({
    direction: {
        type: String,
        default: DIRECTION_OUTBOUND
    }
})

const { t } = useI18n()
const { loading, downloadCsv } = usePeeringOverview()
const dataTable = ref(null)

const direction = computed(() => props.direction)
const config = computed(() => OVERVIEW_DIRECTIONS[direction.value])

const menuItems = computed(() => [
    { label: t('Inbound Rules'), icon: 'fas fa-sign-in-alt', to: { name: 'peeringOverviewInbound' } },
    { label: t('Outbound Rules'), icon: 'fas fa-sign-out-alt', to: { name: 'peeringOverviewOutbound' } }
])

const visibleColumns = ref(loadVisibleColumns(direction.value))
watch(direction, (value) => {
    visibleColumns.value = loadVisibleColumns(value)
})

const canEditAny = computed(() => aclCanResource('update', config.value.aclResource) ||
    aclCanResource('update', 'peeringgroups') ||
    aclCanResource('update', 'peeringservers'))

function formatNotDefined (value) {
    return value === null || value === undefined || value === '' ? t('N/D') : value
}

function formatState (value) {
    if (value === null || value === undefined) { return '' }
    return value ? t('Enabled') : t('Disabled')
}

const columnDefinitions = computed(() => ({
    callee_prefix: { label: t('Callee Prefix') },
    callee_pattern: { label: t('Callee Pattern') },
    caller_pattern: { label: t('Caller Pattern') },
    description: { label: t('Description') },
    field: { label: t('Field') },
    pattern: { label: t('Pattern') },
    reject_code: { label: t('Reject Code') },
    reject_reason: { label: t('Reject Reason') },
    priority: { label: t('Rule Priority') },
    enabled: { label: t('State'), format: formatState },
    group_name: { label: t('Peer Group') },
    server_name: { label: t('Peer Name') },
    server_host: { label: t('Peer Host') },
    server_ip: { label: t('Peer IP') },
    server_port: { label: t('Peer Port') },
    server_transport: { label: t('Peer Proto'), format: transportLabel },
    server_enabled: { label: t('Peer State'), format: formatState },
    group_priority: { label: t('Group Priority') },
    server_weight: { label: t('Weight') }
}))

const allColumns = computed(() => config.value.columns.map((name) => {
    const { format, ...definition } = columnDefinitions.value[name]
    return {
        name,
        field: name,
        sortable: true,
        align: 'left',
        ...definition,
        format: (value) => formatNotDefined(format ? format(value) : value)
    }
}))

const columns = computed(() => [
    {
        name: 'rule_id',
        label: t('ID'),
        field: 'rule_id',
        sortable: true,
        align: 'left'
    },
    ...allColumns.value.filter((column) => visibleColumns.value.includes(column.name))
])

const searchCriteriaConfig = computed(() => config.value.searchCriteria.map((criteria) => ({
    criteria,
    label: columnDefinitions.value[criteria].label,
    component: 'input'
})))

function toggleColumn (name, visible) {
    const selected = visible
        ? [...visibleColumns.value, name]
        : visibleColumns.value.filter((column) => column !== name)
    visibleColumns.value = config.value.columns.filter((column) => selected.includes(column))
    saveVisibleColumns(direction.value, visibleColumns.value)
}

function resetColumns () {
    visibleColumns.value = [...config.value.defaultColumns]
    saveVisibleColumns(direction.value, visibleColumns.value)
}

function rowActions ({ row }) {
    const hasServer = row.server_id !== null && row.server_id !== undefined
    return [
        {
            id: 'editRule',
            label: t('Edit Rule'),
            icon: 'edit',
            color: 'primary',
            visible: aclCanResource('update', config.value.aclResource),
            to: config.value.ruleEditTo(row)
        },
        {
            id: 'editGroup',
            label: t('Edit Group'),
            icon: 'swap_horiz',
            color: 'primary',
            visible: aclCanResource('update', 'peeringgroups'),
            to: { name: 'peeringGroupEdit', params: { id: row.group_id } }
        },
        {
            id: 'editServer',
            label: t('Edit Server'),
            icon: 'account_tree',
            color: 'primary',
            visible: hasServer && aclCanResource('update', 'peeringservers'),
            to: hasServer
                ? { name: 'peeringGroupServerEdit', params: { id: row.group_id, serverId: row.server_id } }
                : undefined
        }
    ]
}

async function downloadOverviewCsv () {
    const table = dataTable.value
    await downloadCsv({
        direction: direction.value,
        params: buildOverviewCsvParams({
            filter: table?.tableFilter,
            // the list request falls back to the first criteria too
            filterCriteria: table?.tableFilterCriteria || config.value.searchCriteria[0],
            wildcard: true,
            sortBy: table?.tablePagination?.sortBy,
            descending: table?.tablePagination?.descending
        })
    })
}

async function refresh () {
    await dataTable.value?.refresh({ force: true })
}
</script>
