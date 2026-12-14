/**
 * @jest-environment jsdom
 */
import {
    DIRECTION_INBOUND,
    DIRECTION_OUTBOUND,
    OVERVIEW_DIRECTIONS,
    buildOverviewCsvParams,
    loadVisibleColumns,
    normaliseDirection,
    saveVisibleColumns,
    transportLabel
} from 'src/helpers/peering-overview'

describe('peering-overview helpers', () => {
    afterEach(() => {
        localStorage.clear()
        jest.restoreAllMocks()
    })

    describe('normaliseDirection', () => {
        it('keeps inbound', () => {
            expect(normaliseDirection('inbound')).toBe(DIRECTION_INBOUND)
        })

        it.each(['outbound', undefined, null, '', 'INBOUND', ['inbound']])('falls back to outbound for %p', (value) => {
            expect(normaliseDirection(value)).toBe(DIRECTION_OUTBOUND)
        })
    })

    describe('loadVisibleColumns', () => {
        it('returns the defaults when nothing is saved', () => {
            expect(loadVisibleColumns(DIRECTION_OUTBOUND)).toEqual(OVERVIEW_DIRECTIONS.outbound.defaultColumns)
            expect(loadVisibleColumns(DIRECTION_INBOUND)).toEqual(OVERVIEW_DIRECTIONS.inbound.defaultColumns)
        })

        it('returns the default columns of the direction', () => {
            expect(loadVisibleColumns(DIRECTION_OUTBOUND)).toEqual([
                'callee_prefix', 'enabled', 'description', 'group_name', 'server_name',
                'server_host', 'server_ip', 'server_enabled', 'group_priority', 'server_weight'
            ])
        })

        it('returns a copy of the defaults', () => {
            const columns = loadVisibleColumns(DIRECTION_OUTBOUND)
            columns.push('changed')
            expect(OVERVIEW_DIRECTIONS.outbound.defaultColumns).not.toContain('changed')
        })

        it('returns the saved columns of the direction in column order', () => {
            saveVisibleColumns(DIRECTION_OUTBOUND, ['server_port', 'callee_pattern'])
            expect(loadVisibleColumns(DIRECTION_OUTBOUND)).toEqual(['callee_pattern', 'server_port'])
            expect(loadVisibleColumns(DIRECTION_INBOUND)).toEqual(OVERVIEW_DIRECTIONS.inbound.defaultColumns)
        })

        it('keeps an empty selection', () => {
            saveVisibleColumns(DIRECTION_INBOUND, [])
            expect(loadVisibleColumns(DIRECTION_INBOUND)).toEqual([])
        })

        it('drops columns unknown to the direction', () => {
            saveVisibleColumns(DIRECTION_INBOUND, ['pattern', 'callee_prefix', 'removed_column'])
            expect(loadVisibleColumns(DIRECTION_INBOUND)).toEqual(['pattern'])
        })

        it.each(['not json', '{"a":1}', '"pattern"', 'null'])('returns the defaults for the saved value %p', (value) => {
            localStorage.setItem('peeringOverviewColumns_outbound', value)
            expect(loadVisibleColumns(DIRECTION_OUTBOUND)).toEqual(OVERVIEW_DIRECTIONS.outbound.defaultColumns)
        })

        it('returns the defaults when the storage throws', () => {
            jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
                throw new Error('blocked')
            })
            expect(loadVisibleColumns(DIRECTION_OUTBOUND)).toEqual(OVERVIEW_DIRECTIONS.outbound.defaultColumns)
        })
    })

    describe('saveVisibleColumns', () => {
        it('ignores storage errors', () => {
            jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
                throw new Error('quota')
            })
            expect(() => saveVisibleColumns(DIRECTION_OUTBOUND, ['enabled'])).not.toThrow()
        })
    })

    describe('buildOverviewCsvParams', () => {
        it('returns no params without search and order', () => {
            expect(buildOverviewCsvParams()).toEqual({})
            expect(buildOverviewCsvParams({ filter: '  ', filterCriteria: 'group_name', wildcard: true })).toEqual({})
        })

        it('wraps the search text in wildcards', () => {
            expect(buildOverviewCsvParams({ filter: ' carrier ', filterCriteria: 'group_name', wildcard: true }))
                .toEqual({ group_name: '*carrier*' })
        })

        it('appends a wildcard for suffix searches', () => {
            expect(buildOverviewCsvParams({ filter: '43', filterCriteria: 'callee_prefix', wildcard: 'suffix' }))
                .toEqual({ callee_prefix: '43*' })
        })

        it('sends the search text as is without wildcard', () => {
            expect(buildOverviewCsvParams({ filter: '43', filterCriteria: 'callee_prefix', wildcard: false }))
                .toEqual({ callee_prefix: '43' })
        })

        it('ignores a search text without criteria', () => {
            expect(buildOverviewCsvParams({ filter: '43', wildcard: true })).toEqual({})
        })

        it('sends the order of the table', () => {
            expect(buildOverviewCsvParams({ sortBy: 'group_name', descending: true }))
                .toEqual({ order_by: 'group_name', order_by_direction: 'desc' })
            expect(buildOverviewCsvParams({ sortBy: 'group_name', descending: false }))
                .toEqual({ order_by: 'group_name', order_by_direction: 'asc' })
        })

        it('combines search and order', () => {
            expect(buildOverviewCsvParams({
                filter: 'x',
                filterCriteria: 'description',
                wildcard: true,
                sortBy: 'rule_id',
                descending: false
            })).toEqual({ description: '*x*', order_by: 'rule_id', order_by_direction: 'asc' })
        })
    })

    describe('transportLabel', () => {
        it.each([[1, 'UDP'], [2, 'TCP'], [3, 'TLS'], [null, ''], [undefined, ''], [9, '']])('maps %p to %p', (value, label) => {
            expect(transportLabel(value)).toBe(label)
        })
    })

    describe('OVERVIEW_DIRECTIONS', () => {
        it('derives the search criteria from the searchable columns, in column order', () => {
            expect(OVERVIEW_DIRECTIONS.outbound.searchCriteria).toEqual([
                'callee_prefix', 'callee_pattern', 'caller_pattern', 'description',
                'group_name', 'server_name', 'server_host', 'server_ip'
            ])
            expect(OVERVIEW_DIRECTIONS.inbound.searchCriteria).toEqual([
                'field', 'pattern', 'reject_reason', 'group_name', 'server_name', 'server_host', 'server_ip'
            ])
        })

        it('builds the rule edit route of a row', () => {
            const row = { group_id: 7, rule_id: 3, server_id: 5 }
            expect(OVERVIEW_DIRECTIONS.outbound.ruleEditTo(row))
                .toEqual({ name: 'peeringGroupDetailsOutboundRuleEdit', params: { id: 7, outboundrulesId: 3 } })
            expect(OVERVIEW_DIRECTIONS.inbound.ruleEditTo(row))
                .toEqual({ name: 'peeringGroupDetailsInboundRuleEdit', params: { id: 7, inboundrulesId: 3 } })
        })
    })
})
