import _ from 'lodash'
import { createdEntity } from 'src/api/created-entity'
import {
    apiDownloadFile, apiGet, apiPost, apiPut
} from 'src/api/ngcpAPI'
import { ajaxFetchTable } from 'src/api/ngcpPanelAPI'

const columns = [
    'id',
    'reseller_id',
    'name'
]
export async function downloadTimeSet (context, id) {
    const apiGetOptions = {
        resource: 'timesets',
        resourceId: id,
        config: {
            headers: {
                Accept: 'text/calendar'
            }
        }
    }

    await apiDownloadFile({
        apiGetOptions,
        defaultFileName: 'calendar.ics',
        defaultContentType: 'text/calendar'
    })
}

export async function createTimeSet (context, payload) {
    const formData = new FormData()
    const fields = _.clone(payload)
    delete fields.calendarfile
    const json = JSON.stringify(fields)
    formData.append('json', json)
    if (payload.calendarfile) {
        formData.append('calendarfile', payload.calendarfile)
    }
    const res = await apiPost({
        resource: 'timesets',
        data: formData
    })
    return createdEntity('timesets', res)
}

export async function updateTimeSet (context, payload) {
    const formData = new FormData()
    const fields = _.clone(payload)
    delete fields.calendarfile
    const json = JSON.stringify(fields)
    formData.append('json', json)
    if (payload.calendarfile) {
        formData.append('calendarfile', payload.calendarfile)
    }
    return apiPut({
        resource: 'timesets',
        resourceId: payload.id,
        data: formData
    })
}

export async function loadTimeSet (context, payload) {
    const timeSets = await apiGet({
        resource: 'timesets'
    })
    const timeSet = timeSets.data.items.find((timeset) => timeset.id === payload.id)
    return timeSet
}

export async function fetchtimeset ({ commit }, options) {
    return ajaxFetchTable('/timeset/fieldajax', columns, options)
}

export async function filterTimeSets ({ commit, dispatch }, filter) {
    const filterObj = (typeof filter === 'object') ? filter : { filter }
    const page = filterObj.page ?? 1
    const rowsPerPage = filterObj.rows ?? 10

    const timesets = await dispatch('timeSets/fetchtimeset', {
        filter: filterObj.filter,
        pagination: {
            sortBy: filterObj.order_by ?? 'id',
            descending: filterObj.order_by_direction === 'desc',
            page: page === 0 ? 1 : page,
            rowsPerPage,
            rowsNumber: null
        }
    }, { root: true })
    commit('filterTimeSets', {
        timesets: _.get(timesets, 'aaData', []),
        page
    })
}
