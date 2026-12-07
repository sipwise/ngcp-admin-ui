import { i18n } from 'boot/i18n'
import { createdEntity } from 'src/api/created-entity'
import {
    apiDownloadFile,
    apiGet,
    apiGetList,
    apiPatchField,
    apiPost,
    apiPut
} from 'src/api/ngcpAPI'
import { getTimeSetEventUploadErrorNumber } from 'src/helpers/time-set-events'
import { withUploadErrors } from 'src/helpers/upload-errors'

const TIME_SETS_RESOURCE = 'v2/time-sets'

function toTimeSetFields ({ name, reseller_id: resellerId }) {
    const fields = { name }
    if (resellerId !== undefined && resellerId !== null) {
        fields.reseller_id = resellerId
    }
    return fields
}

// Wraps withUploadErrors so that each error caused by an event is
// prefixed with that event's number (e.g. "Event 3:"). Errors whose pointer
// doesn't refer to an event get no prefix.
function withEventUploadErrors (request, eventsPointer) {
    return withUploadErrors(request, (pointer) => {
        const number = getTimeSetEventUploadErrorNumber(pointer, eventsPointer)
        return number ? i18n.global.t('Event {number}:', { number }) : null
    })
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
    const res = payload.calendarfile
        ? await withEventUploadErrors(() => apiPost({
            resource: TIME_SETS_RESOURCE,
            data: toMultipart(fields, payload.calendarfile)
        }), '/events')
        : await apiPost({
            resource: TIME_SETS_RESOURCE,
            data: fields
        })
    return createdEntity(TIME_SETS_RESOURCE, res)
}

export async function updateTimeSet (context, payload) {
    const fields = toTimeSetFields(payload)
    if (payload.calendarfile) {
        return withEventUploadErrors(() => apiPut({
            path: `${TIME_SETS_RESOURCE}/${payload.id}`,
            data: toMultipart(fields, payload.calendarfile)
        }), '/events')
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

export async function createTimeSetEvent (context, { timeSetId, data }) {
    await apiPost({
        resource: `${TIME_SETS_RESOURCE}/${timeSetId}/events`,
        data
    })
}

export async function updateTimeSetEvent (context, { timeSetId, eventId, data }) {
    await apiPut({
        resource: `${TIME_SETS_RESOURCE}/${timeSetId}/events`,
        resourceId: eventId,
        data
    })
}

export async function uploadTimeSetEvents ({ rootGetters }, { timeSetId, file, purgeExisting }) {
    if (!purgeExisting) {
        const formData = new FormData()
        formData.append('file', file)
        await withEventUploadErrors(() => apiPost({
            resource: `${TIME_SETS_RESOURCE}/${timeSetId}/events`,
            data: formData
        }), '')
        return
    }
    const { data: timeSet } = await apiGet({
        resource: TIME_SETS_RESOURCE,
        resourceId: timeSetId
    })
    const fields = {
        name: timeSet.name,
        reseller_id: rootGetters['user/isReseller'] ? undefined : timeSet.reseller_id
    }
    await withEventUploadErrors(() => apiPut({
        path: `${TIME_SETS_RESOURCE}/${timeSetId}`,
        data: toMultipart(fields, file)
    }), '/events')
}
