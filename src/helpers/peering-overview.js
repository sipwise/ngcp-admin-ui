export const DIRECTION_OUTBOUND = 'outbound'
export const DIRECTION_INBOUND = 'inbound'

const SERVER_COLUMNS = [
    { name: 'group_name', default: true, searchable: true },
    { name: 'server_name', default: true, searchable: true },
    { name: 'server_host', default: true, searchable: true },
    { name: 'server_ip', default: true, searchable: true },
    { name: 'server_port' },
    { name: 'server_transport' },
    { name: 'server_enabled', default: true },
    { name: 'group_priority', default: true },
    { name: 'server_weight', default: true }
]

/**
 * Turns one list of column objects into the column, default and search lists, all in column order.
 */
function defineDirection ({ columns, ...config }) {
    return {
        ...config,
        columns: columns.map((column) => column.name),
        defaultColumns: columns.filter((column) => column.default).map((column) => column.name),
        searchCriteria: columns.filter((column) => column.searchable).map((column) => column.name)
    }
}

export const OVERVIEW_DIRECTIONS = Object.freeze({
    [DIRECTION_OUTBOUND]: defineDirection({
        resourcePath: 'peerings/overview/rules',
        aclResource: 'peeringrules',
        ruleEditTo: (row) => ({
            name: 'peeringGroupDetailsOutboundRuleEdit',
            params: { id: row.group_id, outboundrulesId: row.rule_id }
        }),
        columns: [
            { name: 'callee_prefix', default: true, searchable: true },
            { name: 'callee_pattern', searchable: true },
            { name: 'caller_pattern', searchable: true },
            { name: 'enabled', default: true },
            { name: 'description', default: true, searchable: true },
            ...SERVER_COLUMNS
        ]
    }),
    [DIRECTION_INBOUND]: defineDirection({
        resourcePath: 'peerings/overview/inbound-rules',
        aclResource: 'peeringinboundrules',
        ruleEditTo: (row) => ({
            name: 'peeringGroupDetailsInboundRuleEdit',
            params: { id: row.group_id, inboundrulesId: row.rule_id }
        }),
        columns: [
            { name: 'field', default: true, searchable: true },
            { name: 'pattern', default: true, searchable: true },
            { name: 'reject_code', default: true },
            { name: 'reject_reason', default: true, searchable: true },
            { name: 'priority', default: true },
            { name: 'enabled', default: true },
            ...SERVER_COLUMNS
        ]
    })
})

const COLUMNS_STORAGE_KEY_PREFIX = 'peeringOverviewColumns_'

const TRANSPORT_LABELS = Object.freeze({
    1: 'UDP',
    2: 'TCP',
    3: 'TLS'
})

export function normaliseDirection (value) {
    return value === DIRECTION_INBOUND ? DIRECTION_INBOUND : DIRECTION_OUTBOUND
}

export function loadVisibleColumns (direction) {
    const config = OVERVIEW_DIRECTIONS[normaliseDirection(direction)]
    let stored = null
    try {
        stored = JSON.parse(localStorage.getItem(`${COLUMNS_STORAGE_KEY_PREFIX}${normaliseDirection(direction)}`))
    } catch {
        stored = null
    }
    if (!Array.isArray(stored)) { return [...config.defaultColumns] }
    return config.columns.filter((column) => stored.includes(column))
}

export function saveVisibleColumns (direction, columns) {
    try {
        localStorage.setItem(`${COLUMNS_STORAGE_KEY_PREFIX}${normaliseDirection(direction)}`, JSON.stringify(columns))
    } catch {
        // private mode or blocked storage: the choice lasts until reload
    }
}

export function buildOverviewCsvParams ({
    filter,
    filterCriteria,
    wildcard,
    sortBy,
    descending
} = {}) {
    const params = {}
    if (sortBy) {
        params.order_by = sortBy
        params.order_by_direction = descending ? 'desc' : 'asc'
    }
    const text = typeof filter === 'string' ? filter.trim() : ''
    if (filterCriteria && text !== '') {
        if (wildcard === 'suffix') { params[filterCriteria] = `${text}*` } else if (wildcard) { params[filterCriteria] = `*${text}*` } else { params[filterCriteria] = text }
    }
    return params
}

export function transportLabel (value) {
    return TRANSPORT_LABELS[value] ?? ''
}
