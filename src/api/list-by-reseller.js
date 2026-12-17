import { apiGetList } from 'src/api/ngcpAPI'

/**
 * Gets one page of a list. With params.reseller_id: the rows of that reseller plus the rows that
 * have no reseller. Without it: all rows, as a plain apiGetList.
 *
 * The API cannot filter by both in one request, so the two lists are requested separately, each
 * from page 1 up to the requested page, and merged by id (any other order_by is ignored).
 */
export async function apiGetListByResellerAndUnassigned (options) {
    const { params } = options
    if (!params?.reseller_id) {
        return apiGetList(options)
    }
    const { page = 1, rows = 10 } = params
    const lists = await Promise.all(
        [
            params.reseller_id, '$null'
        ].map((resellerId) => apiGetList({
            ...options,
            params: {
                ...params,
                reseller_id: resellerId,
                order_by: 'id',
                page: 1,
                rows: page * rows
            }
        }))
    )
    const direction = params.order_by_direction === 'desc' ? -1 : 1
    return {
        items: lists
            .flatMap(({ items }) => items)
            .sort((a, b) => (a.id - b.id) * direction)
            .slice((page - 1) * rows, page * rows),
        totalItems: lists.reduce((total, { totalItems }) => total + totalItems, 0)
    }
}
