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
        resourceSearchField: 'contact_email',
        resourceSearchWildcard: 'suffix',
        filter: options.filter,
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

export async function filterContracts ({ commit, dispatch }, filter) {
    const filterObj = (typeof filter === 'object') ? filter : { filter }

    let type
    if (filterObj?.isReseller) {
        type = 'reseller'
    } else if (filterObj?.isSippeering) {
        type = 'sippeering'
    }

    const page = filterObj.page ?? 1
    const rowsPerPage = filterObj.rows ?? 10
    // Options read "<id> - <email>", so a numeric search looks up the contract id
    const search = String(filterObj.filter ?? '').trim()
    const isIdSearch = /^\d+$/.test(search)

    const contracts = await dispatch('contracts/fetchContracts', {
        filter: isIdSearch ? undefined : filterObj.filter,
        resourceDefaultFilters: {
            expand: 'contact_id',
            ...(type ? { type } : {}),
            ...(filterObj?.isReseller ? resellerAssignedFilters(filterObj.includeContractId) : {}),
            ...(isIdSearch ? { id: search } : {})
        },
        pagination: {
            sortBy: filterObj.order_by ?? 'id',
            descending: filterObj.order_by_direction === 'desc',
            page: page === 0 ? 1 : page,
            rowsPerPage,
            rowsNumber: null
        }
    }, { root: true })
    commit('filterContracts', {
        contracts: contracts.items,
        page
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
