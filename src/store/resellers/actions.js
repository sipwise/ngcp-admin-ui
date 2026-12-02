import saveAs from 'file-saver'
import { createdEntity } from 'src/api/created-entity'
import {
    apiGet,
    apiGetPaginatedList,
    apiPatchReplace,
    apiPost,
    apiPut
} from 'src/api/ngcpAPI'
import { createEmptyTxtFile } from 'src/helpers/file'

export async function createReseller ({ commit }, data) {
    const res = await apiPost({ resource: 'v2/resellers', data })
    return createdEntity('v2/resellers', res)
}

export async function updateReseller (context, payload) {
    return apiPut({
        resource: 'v2/resellers',
        resourceId: payload.id,
        data: payload
    })
}

export async function fetchResellers ({ commit }, options) {
    return apiGetPaginatedList({
        resource: 'v2/resellers',
        resourceSearchField: 'name',
        resourceSearchWildcard: true,
        filter: options.filter,
        resourceDefaultFilters: options.resourceDefaultFilters
    }, options.pagination)
}

export async function toggleEnableRTC ({ commit, state }, options) {
    commit('resellerListRequesting', {
        pagination: state.resellerListPagination,
        filter: state.resellerListFilter
    })
    try {
        const sanitizedValue = this.$toVerbalBoolean(options.value)
        const res = await apiPatchReplace({
            resource: 'resellers',
            resourceId: options.id,
            field: 'enable_rtc',
            value: options.value
        })
        if (res === true) {
            commit('resellerUpdateValue', {
                id: options.id,
                field: 'enable_rtc',
                value: sanitizedValue
            })
            commit('resellerListSucceeded')
        } else {
            commit('resellerListFailed')
        }
    } catch (err) {
        commit('resellerListFailed')
    }
}

export async function filterResellers ({ commit, dispatch }, filter) {
    const filterObj = (typeof filter === 'object') ? filter : { filter }
    const page = filterObj.page ?? 1
    const rowsPerPage = filterObj.rows ?? 10
    const status = filterObj.status || 'active,locked'

    const resellers = await dispatch('resellers/fetchResellers', {
        filter: filterObj.filter,
        resourceDefaultFilters: { status },
        pagination: {
            sortBy: filterObj.order_by ?? 'id',
            descending: filterObj.order_by_direction === 'desc',
            page: page === 0 ? 1 : page,
            rowsPerPage,
            rowsNumber: null
        }
    }, { root: true })

    commit('filterResellers', {
        resellers: resellers.items,
        page
    })
}

export async function updateBranding ({ state }, payload) {
    const resource = 'resellerbrandings'
    const formData = new FormData()
    const jsonPayload = {
        csc_color_primary: payload.data.csc_color_primary,
        csc_color_secondary: payload.data.csc_color_secondary,
        css: payload.data.css,
        ...(payload.resellerId && { reseller_id: payload.resellerId })
    }

    formData.append('logo', payload.data.logo_image || createEmptyTxtFile())
    formData.append('json', JSON.stringify(jsonPayload))

    const apiMethod = state.branding.id ? apiPut : apiPost

    return apiMethod({
        resource,
        data: formData,
        ...(state.branding.id && { resourceId: state.branding.id })
    })
}

/**
 * Fetch branding for reseller users (no resellerId needed - API returns their own branding)
 */
export async function fetchBranding (context, payload) {
    const result = {
        logo_image: null,
        csc_color_primary: null,
        csc_color_secondary: null,
        css: null,
        id: null
    }

    try {
        const brandingRes = await apiGet({
            resource: 'resellerbrandings'
        })

        const brandingItem = brandingRes.data?.items?.[0]

        result.csc_color_primary = brandingItem?.csc_color_primary ?? null
        result.csc_color_secondary = brandingItem?.csc_color_secondary ?? null
        result.css = brandingItem?.css ?? null
        result.id = brandingItem?.id ?? null

        if (brandingItem) {
            await fetchBrandingLogo(result, payload?.header)
        }
    } finally {
        context.commit('brandingSucceeded', result)
    }
}

/**
 * Fetch branding for admin users viewing a specific reseller's branding
 */
export async function fetchResellerBranding (context, payload) {
    const result = {
        logo_image: null,
        csc_color_primary: null,
        csc_color_secondary: null,
        css: null,
        id: null
    }

    try {
        const brandingRes = await apiGet({
            resource: 'resellerbrandings'
        })

        const brandingItem = brandingRes.data?.items?.find(
            (item) => item.reseller_id === Number(payload?.resellerId)
        )

        result.csc_color_primary = brandingItem?.csc_color_primary ?? null
        result.csc_color_secondary = brandingItem?.csc_color_secondary ?? null
        result.css = brandingItem?.css ?? null
        result.id = brandingItem?.id ?? null

        if (brandingItem) {
            await fetchBrandingLogo(result, payload?.header, payload?.resellerId)
        }
    } finally {
        context.commit('brandingSucceeded', result)
    }
}

async function fetchBrandingLogo (result, header = {}, resellerId = null) {
    const logoData = {
        resource: 'resellerbrandinglogos',
        config: {
            responseType: 'blob',
            headers: {
                Accept: 'application/octet-stream',
                ...header
            },
            ...(resellerId && { params: { reseller_id: resellerId } })
        }
    }

    try {
        const logoRes = await apiGet(logoData)
        result.logo_image = new File([logoRes.data], 'logo')
    } catch (logoErr) {
        // 404 is expected if user has branding but no logo set - not an error
        const isNotFound = logoErr?.response?.status === 404
        if (!isNotFound) {
            throw logoErr
        }
    }
}

export async function downloadPhonebookCSV (context, resellerId) {
    const config = {
        headers: {
            Accept: 'text/csv'
        }
    }
    const resource = resellerId
        ? `v2/resellers/${resellerId}/phonebook`
        : 'v2/resellers/phonebook'

    const apiGetOptions = { resource, config }
    const res = await apiGet(apiGetOptions)
    saveAs(
        new Blob([res.data], { type: res.headers?.['content-type'] || 'text/csv' }),
        'reseller_phonebook.csv'
    )
}
