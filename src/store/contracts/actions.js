import _ from 'lodash'
import { createdEntity } from 'src/api/created-entity'
import {
    apiGetList,
    apiGetPaginatedList,
    apiPatchReplace,
    apiPost,
    apiPutMinimal
} from 'src/api/ngcpAPI'

export async function fetchContracts ({ commit }, options) {
    return apiGetPaginatedList({
        resource: 'contracts',
        resourceDefaultFilters: options.resourceDefaultFilters
    }, options.pagination)
}

// Free contracts only, plus the edited reseller's current one
function resellerAssignedFilters (includeContractId) {
    return {
        reseller_assigned: 0,
        ...(includeContractId ? { include_id: includeContractId } : {})
    }
}

function contractSearchFilters (searchField, search) {
    switch (searchField) {
        case 'id':
            return { id: search }
        case 'contact_email':
            return { contact_email: `${search}*` }
        case 'external_id':
            return { external_id: `*${search}*` }
        default:
            return {}
    }
}

/**
 * Options read "<id> - <email> (<external id>)", so the search term can be any of the three.
 * The API combines filters with AND, so the first page searches the id (digits only) or the
 * email, and falls back to the external id when that finds nothing. Later pages reuse the
 * field the first page settled on, so "load more" stays on the same result set.
 */
export async function filterContracts ({ commit, dispatch, state }, filter) {
    const filterObj = (typeof filter === 'object') ? filter : { filter }

    let type
    if (filterObj?.isReseller) {
        type = 'reseller'
    } else if (filterObj?.isSippeering) {
        type = 'sippeering'
    }

    const page = filterObj.page ?? 1
    const isFirstPage = page <= 1
    const rowsPerPage = filterObj.rows ?? 10
    const search = String(filterObj.filter ?? '').trim()

    const fetchPage = (searchField) => dispatch('contracts/fetchContracts', {
        resourceDefaultFilters: {
            expand: 'contact_id',
            ...(type ? { type } : {}),
            ...(filterObj?.isReseller ? resellerAssignedFilters(filterObj.includeContractId) : {}),
            ...contractSearchFilters(searchField, search)
        },
        pagination: {
            sortBy: filterObj.order_by ?? 'id',
            descending: filterObj.order_by_direction === 'desc',
            page: isFirstPage ? 1 : page,
            rowsPerPage,
            rowsNumber: null
        }
    }, { root: true })

    let searchField = null
    if (search) {
        const onlyDigits = /^\d+$/
        const primaryField = onlyDigits.test(search) ? 'id' : 'contact_email'
        searchField = isFirstPage ? primaryField : (state.contractSearchField ?? primaryField)
    }
    let contracts = await fetchPage(searchField)
    if (isFirstPage && search && contracts.items.length === 0) {
        searchField = 'external_id'
        contracts = await fetchPage(searchField)
    }
    commit('filterContracts', {
        contracts: contracts.items,
        page,
        searchField
    })
}

export async function filterSystemContacts ({ commit }, filter) {
    const transformedFilter = (typeof filter === 'object') ? filter?.filter : filter
    const contacts = await apiGetList({
        resource: 'systemcontacts',
        params: {
            email: `${transformedFilter}*`
        }
    })
    commit('filterSystemContacts', _.get(contacts, 'items', []))
}

export async function fetchCustomerContacts ({ commit }, filter) {
    const transformedFilter = (typeof filter === 'object') ? filter?.filter : filter
    const contacts = await apiGetList({
        resource: 'customercontacts',
        params: {
            email: `*${transformedFilter}*`
        }
    })
    commit('customerContacts', _.get(contacts, 'items', []))
}

export async function createContract ({ commit }, data) {
    data.billing_profile_definition = 'profiles'
    if (data.billing_profile_id) {
        data.billing_profiles = [
            {
                profile_id: data.billing_profile_id,
                start: null,
                stop: null
            },
            ...data.billing_profiles
        ]
        delete data.billing_profile_id
    }
    const res = await apiPost({
        resource: 'contracts',
        data
    })
    return createdEntity('contracts', res, { expand: 'contact_id' })
}

export async function updateContract ({ commit }, data) {
    const resourceId = data.id
    delete data.id
    data.billing_profile_definition = 'profiles'
    if (data.billing_profile_id) {
        const billingProfileId = data.billing_profile_id
        delete data.billing_profile_id
        await apiPatchReplace({
            resource: 'contracts',
            resourceId,
            field: 'billing_profile_id',
            value: billingProfileId
        })
    }
    await apiPutMinimal({
        resource: 'contracts',
        resourceId,
        data
    })
}

export async function activateBillingProfile ({ commit }, { contractId, billingProfileId }) {
    return apiPatchReplace({
        resource: 'contracts',
        resourceId: contractId,
        field: 'billing_profile_id',
        value: billingProfileId
    })
}
