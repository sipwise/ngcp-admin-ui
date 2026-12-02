import saveAs from 'file-saver'
import { createdEntity } from 'src/api/created-entity'
import {
    apiDelete,
    apiGet,
    apiGetList,
    apiPatchField,
    apiPatchReplace,
    apiPost,
    apiPut,
    apiPutMinimal
} from 'src/api/ngcpAPI'
import { getApiErrorEntriesForItem, getApiErrorMessage } from 'src/helpers/http-error'

export async function createCustomer ({ commit }, data) {
    data.billing_profile_definition = 'profiles'
    if (data.billing_profile_id) {
        data.billing_profiles = [
            {
                profile_id: data.billing_profile_id,
                network_id: null,
                start: null,
                stop: null
            },
            ...data.billing_profiles
        ]
        delete data.billing_profile_id
    }
    const res = await apiPost({
        resource: 'customers',
        data
    })
    return createdEntity('customers', res, { expand: 'contact_id' })
}

export async function updateCustomer (context, payload) {
    const resourceId = payload.id
    delete payload.id
    payload.billing_profile_definition = 'profiles'
    if (Object.hasOwn(payload, 'profile_package_id')) {
        const profilePackageId = payload.profile_package_id
        delete payload.profile_package_id
        await apiPatchReplace({
            resource: 'customers',
            resourceId,
            field: 'profile_package_id',
            value: profilePackageId
        })
    }
    if (Object.hasOwn(payload, 'billing_profile_id')) {
        const billingProfileId = payload.billing_profile_id
        delete payload.billing_profile_id
        await apiPatchReplace({
            resource: 'customers',
            resourceId,
            field: 'billing_profile_id',
            value: billingProfileId
        })
    }
    return apiPut({
        resource: 'customers',
        resourceId,
        data: payload
    })
}

export async function downloadPhonebookCSV (context, customerId = 0) {
    const config = {
        headers: {
            Accept: 'text/csv'
        }
    }
    const apiGetOptions = {
        resource: `v2/customers/${customerId}/phonebook`,
        config
    }
    const res = await apiGet(apiGetOptions)
    saveAs(new Blob([res.data], { type: res.headers['content-type'] || 'text/csv' }), 'customer_phonebook.csv')
}

export async function createSubscriber ({ commit }, data) {
    const res = await apiPost({
        resource: 'subscribers',
        data
    })
    // TODO ask backend to return data of newly created subscriber
    return res?.headers?.location.split('subscribers/')[1]
}

export async function updateSubscriber ({ commit }, data) {
    if (data.pbx_group_ids === null) {
        data.pbx_group_ids = []
    }
    return await apiPut({
        resource: 'subscribers',
        resourceId: data.id,
        data
    })
}

export async function updatePbxGroups ({ commit }, data) {
    if (data.pbx_group_ids === null) {
        data.pbx_group_ids = []
    }
    const path = `/subscribers/${data.id}`
    const listData = [
        {
            op: 'replace',
            path: '/alias_numbers',
            value: data.alias_numbers
        },
        {
            op: 'replace',
            path: '/display_name',
            value: data.display_name
        },
        {
            op: 'replace',
            path: '/pbx_extension',
            value: data.pbx_extension
        },
        {
            op: 'replace',
            path: '/pbx_hunt_cancel_mode',
            value: data.pbx_hunt_cancel_mode
        },
        {
            op: 'replace',
            path: '/pbx_hunt_policy',
            value: data.pbx_hunt_policy
        },
        {
            op: 'replace',
            path: '/pbx_hunt_timeout',
            value: data.pbx_hunt_timeout
        }]
    return await apiPatchField(path, listData)
}

export async function fetchCustomerSubscribers ({ commit }, customerId) {
    return await apiGetList({
        resource: 'subscribers',
        params: {
            page: 1,
            rows: 1,
            customer_id: customerId
        }
    })
}

export async function assignNumberToSubscriber ({ commit }, { numberId, subscriberId }) {
    await apiPatchReplace({
        resource: 'numbers',
        resourceId: numberId,
        field: 'subscriber_id',
        value: subscriberId
    })
}

export async function assignNumbersToSubscriber ({ dispatch }, { subscriberId, numberIds }) {
    if (numberIds && numberIds.length > 0) {
        const numberRequests = []
        numberIds.forEach((numberId) => {
            numberRequests.push(dispatch('assignNumberToSubscriber', {
                numberId,
                subscriberId
            }))
        })
        await Promise.allSettled(numberRequests)
    }
}

export async function unassignNumbers ({ dispatch }, { numberIds, customerId }) {
    const list = await apiGetList({
        resource: 'subscribers',
        params: {
            page: 1,
            rows: 1,
            is_pbx_pilot: true,
            customer_id: customerId
        }
    })
    const pilot = list?.items?.[0]
    if (pilot) {
        await dispatch('assignNumbersToSubscriber', {
            subscriberId: pilot.id,
            numberIds
        })
    }
}

export async function loadFraudPreferences ({ commit }, customerId) {
    const res = await apiGet({
        resource: 'customerfraudpreferences',
        resourceId: customerId
    })
    commit('commitFraudLimits', res?.data || null)
}

export async function updateFraudPreferences (context, payload) {
    return apiPut({
        resource: 'customerfraudpreferences',
        resourceId: payload.id,
        data: payload
    })
}

export async function createLocation ({ commit }, data) {
    await apiPost({
        resource: 'customerlocations',
        data
    })
}

export async function updateCustomerLocation (context, payload) {
    const params = {}
    params.contract_id = payload.contract_id
    await apiPutMinimal({
        resource: 'customerlocations',
        resourceId: payload.id,
        data: payload,
        config: {
            params
        }
    })
}

export async function loadCustomerSpeedDials (context, customerId) {
    const res = await apiGet({
        resource: 'v2/customerspeeddials',
        config: {
            params: {
                customer_id: customerId
            }
        }
    })
    return res?.data.items || []
}

export async function updateCustomerSpeedDials (context, payload) {
    const originalSpeedDials = new Map(
        (payload.originalData || []).map((speeddial) => [speeddial.id, speeddial])
    )
    const existingSpeedDials = payload.data.filter((speeddial) => {
        const original = originalSpeedDials.get(speeddial.id)
        return speeddial.id && (!original ||
            speeddial.slot !== original.slot ||
            speeddial.destination !== original.destination)
    })
    const newSpeedDials = payload.data.filter((speeddial) => {
        return !speeddial.id
    })
    const failures = []
    for (const speeddial of existingSpeedDials) {
        try {
            await apiPutMinimal({
                resource: 'v2/customerspeeddials',
                resourceId: speeddial.id,
                data: speeddial
            })
        } catch (reason) {
            failures.push({ reason, speedDial: speeddial })
        }
    }
    if (newSpeedDials.length > 0) {
        const newSpeedDialData = newSpeedDials.map((speeddial) => {
            return {
                ...speeddial,
                customer_id: payload.customer_id
            }
        })
        try {
            await apiPost({
                resource: 'v2/customerspeeddials',
                data: newSpeedDialData
            })
        } catch (reason) {
            const itemErrors = newSpeedDials.map((speedDial, index) => {
                return getApiErrorEntriesForItem(reason?.response?.data, index)
            })
            const hasItemErrors = itemErrors.some((entries) => entries.length > 0)
            failures.push(...newSpeedDials.map((speedDial, index) => {
                if (!hasItemErrors) {
                    return { reason, speedDial }
                }
                const message = itemErrors[index].length > 0
                    ? getApiErrorMessage({ errors: itemErrors[index] })
                    : null
                return { reason, speedDial, message }
            }))
        }
    }
    return failures
}

export async function deleteCustomerSpeedDial ({ commit }, speedDialId) {
    await apiDelete({
        resource: 'v2/customerspeeddials',
        resourceId: speedDialId
    })
}

export async function loadContractBalance ({ commit }, contactId) {
    const res = await apiGet({
        resource: 'balanceintervals',
        config: {
            params: {
                contact_id: contactId,
                expand: 'billing_profile_id'
            }
        }
    })
    commit('commitContractBalance', res?.data.items[0] || null)
}
export async function updateCashBalance (context, payload) {
    return apiPut({
        resource: 'customerbalances',
        resourceId: payload.id,
        data: payload
    })
}

export async function createTopUpVoucher ({ commit }, data) {
    await apiPost({
        resource: 'topupvouchers',
        data
    })
}

export async function createTopUpCash ({ commit }, data) {
    await apiPost({
        resource: 'topupcash',
        data
    })
}
export async function getPbxDeviceImage (context, id) {
    const response = await apiGet({
        resource: 'pbxdevicemodelimages',
        resourceId: id,
        config: {
            responseType: 'blob',
            headers: {
                'Cache-Control': 'no-cache'
            }
        }
    })
    return URL.createObjectURL(response.data)
}
export async function getDeviceModel (context, id) {
    const res = await apiGet({
        resource: 'pbxdevicemodels',
        resourceId: id
    })
    return res.data
}
export async function getDeviceProfile (context, id) {
    const res = await apiGet({
        resource: 'pbxdeviceprofiles',
        resourceId: id
    })
    return res.data
}
export async function createPbxDevice ({ commit }, data) {
    await apiPost({
        resource: 'pbxdevices',
        data
    })
}
export async function updatePbxDevice (context, payload) {
    return apiPut({
        resource: 'pbxdevices',
        resourceId: payload.id,
        data: payload
    })
}
