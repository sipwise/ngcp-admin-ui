<template>
    <aui-base-sub-context>
        <aui-data-table
            table-id="timesetevents"
            row-key="id"
            resource="timesets"
            :resource-path="`time-sets/${timeSetId}/events`"
            :use-api-v2="true"
            resource-type="api"
            resource-search-field="comment"
            :resource-search-wildcard="true"
            :resource-singular="$t('Event')"
            title=""
            :columns="columns"
            :searchable="true"
            :editable="true"
            :addable="true"
            :deletable="true"
            deletion-subject="id"
            :add-action-routes="[{ name: creationRouteName }]"
            :row-actions="rowActions"
            :row-menu-route-intercept="rowActionRouteIntercept"
            :show-header="false"
            :search-criteria-config="[
                {
                    criteria: 'comment',
                    label: $t('Comment'),
                    component: 'input'
                }
            ]"
        >
            <template
                #custom-component-freq="{ row }"
            >
                {{ formatTimeSetEventRule(row, t, locale) }}
                <q-icon
                    v-if="getRuleProblemText(row)"
                    name="warning"
                    color="warning"
                    size="xs"
                    class="q-ml-xs"
                    data-cy="timeset-event-rule-invalid"
                >
                    <q-tooltip>
                        {{ getRuleProblemText(row) }}
                    </q-tooltip>
                </q-icon>
            </template>
            <template
                #list-actions
            >
                <aui-list-action
                    v-if="canUpdate"
                    icon="fas fa-upload"
                    :label="$t('Upload iCalendar')"
                    data-cy="timeset-events-upload"
                    :to="{ name: uploadRouteName }"
                />
                <aui-list-action
                    icon="fas fa-download"
                    :label="$t('Download iCalendar')"
                    data-cy="timeset-events-download"
                    :disable="loading"
                    @click.stop="downloadCalendar(timeSetId)"
                />
            </template>
        </aui-data-table>
    </aui-base-sub-context>
</template>

<script setup>
import AuiDataTable from 'components/AuiDataTable'
import AuiListAction from 'components/AuiListAction'
import AuiBaseSubContext from 'pages/AuiBaseSubContext'
import { aclCanResource } from 'src/acl'
import { useTimeSetEvents } from 'src/composables/useTimeSetEvents'
import { formatTimeSetEventDuration, formatTimeSetEventRule } from 'src/helpers/time-set-event-format'
import { TIME_SET_EVENT_START_SEARCH_YEARS, getTimeSetEventRuleProblem } from 'src/helpers/time-set-event-rules'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

defineOptions({ name: 'AuiTimeSetEvents' })

const props = defineProps({
    timeSetIdParam: {
        type: String,
        required: true
    },
    creationRouteName: {
        type: String,
        required: true
    },
    editRouteName: {
        type: String,
        required: true
    },
    uploadRouteName: {
        type: String,
        required: true
    }
})

const { t, locale } = useI18n()
const route = useRoute()
const { loading, downloadCalendar } = useTimeSetEvents()

const timeSetId = computed(() => route.params[props.timeSetIdParam])

const canUpdate = computed(() => aclCanResource('update', 'timesets'))

// The check walks the rule for up to the years the start check looks ahead,
// so it runs once per row; the rows are new objects after each fetch
const ruleProblems = new WeakMap()

function getRuleProblemText (row) {
    if (!ruleProblems.has(row)) {
        ruleProblems.set(row, getTimeSetEventRuleProblem(row))
    }
    switch (ruleProblems.get(row)) {
        case 'conflict':
            return t('This rule breaks RFC 5545, so the platform may never apply the event. Edit it to see what to fix.')
        case 'ended':
            return t('Nothing fits this rule before it ends, so the platform never applies the event. Edit it to see what to fix.')
        case 'none':
            return t('Nothing fits this rule in the next {count} years, so the event does not apply in that time. Edit it to see what to fix.',
                { count: TIME_SET_EVENT_START_SEARCH_YEARS })
        default:
            return ''
    }
}

const columns = computed(() => [
    {
        name: 'id',
        label: t('Id'),
        field: 'id',
        sortable: true,
        align: 'center'
    },
    {
        name: 'start',
        label: t('Start'),
        field: 'start',
        align: 'left'
    },
    {
        name: 'end',
        label: t('End / Duration'),
        field: 'end',
        format: (value, row) => value ?? formatTimeSetEventDuration(row.duration, t),
        align: 'left'
    },
    {
        name: 'freq',
        label: t('Repeat'),
        field: 'freq',
        // not editable inline: the flag only lets the table render the slot
        editable: true,
        component: 'custom',
        sortable: true,
        align: 'left'
    },
    {
        name: 'comment',
        label: t('Comment'),
        field: 'comment',
        sortable: true,
        align: 'left'
    }
])

function rowActions () {
    return [props.editRouteName]
}

// the table puts the row id into params.id, which on the reseller details
// page is the reseller: keep the current route's params instead
function rowActionRouteIntercept ({ route: rowRoute, row }) {
    rowRoute.params = {
        ...route.params,
        eventId: row.id
    }
    return rowRoute
}
</script>
