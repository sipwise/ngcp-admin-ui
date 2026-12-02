import { createdEntity } from 'src/api/created-entity'
import {
    apiDownloadFile,
    apiGet,
    apiGetList,
    apiPatchField,
    apiPost,
    apiPut
} from 'src/api/ngcpAPI'

const TIME_SETS_RESOURCE = 'v2/time-sets'

function toTimeSetFields ({ name, reseller_id: resellerId }) {
    const fields = { name }
    if (resellerId !== undefined && resellerId !== null) {
        fields.reseller_id = resellerId
    }
    return fields
}

function toMultipart (fields, file) {
    const formData = new FormData()
    Object.entries(fields).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            formData.append(key, String(value))
        }
    })
    formData.append('file', file)
    return formData
}

export async function downloadTimeSet (context, id) {
    await apiDownloadFile({
        apiGetOptions: {
            resource: TIME_SETS_RESOURCE,
            resourceId: id,
            config: {
                headers: {
                    Accept: 'text/calendar'
                }
            }
        },
        defaultFileName: 'calendar.ics',
        defaultContentType: 'text/calendar'
    })
}

export async function createTimeSet (context, payload) {
    const fields = toTimeSetFields(payload)
    const res = await apiPost({
        resource: TIME_SETS_RESOURCE,
        data: payload.calendarfile ? toMultipart(fields, payload.calendarfile) : fields
    })
    return createdEntity(TIME_SETS_RESOURCE, res)
}

export async function updateTimeSet (context, payload) {
    const fields = toTimeSetFields(payload)
    if (payload.calendarfile) {
        return apiPut({
            path: `${TIME_SETS_RESOURCE}/${payload.id}`,
            data: toMultipart(fields, payload.calendarfile)
        })
    }
    const operations = Object.entries(fields).map(([field, value]) => ({
        op: 'replace',
        path: `/${field}`,
        value
    }))
    return apiPatchField(`${TIME_SETS_RESOURCE}/${payload.id}`, operations)
}

export async function loadTimeSet (context, payload) {
    const res = await apiGet({
        resource: TIME_SETS_RESOURCE,
        resourceId: payload.id
    })
    return res.data
}

export async function filterTimeSets ({ commit }, filter) {
    const filterObj = (typeof filter === 'object') ? filter : { filter }
    const page = filterObj.page ?? 1
    const rows = filterObj.rows ?? 10
    const params = {
        page: page === 0 ? 1 : page,
        rows,
        order_by: filterObj.order_by ?? 'id',
        order_by_direction: filterObj.order_by_direction ?? 'asc'
    }
    if (filterObj.filter) {
        params.name = `*${filterObj.filter}*`
    }
    const { items } = await apiGetList({
        resource: TIME_SETS_RESOURCE,
        rows,
        params
    })
    commit('filterTimeSets', {
        timesets: items,
        page
    })
}
