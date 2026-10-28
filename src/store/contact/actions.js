import { createdEntity } from 'src/api/created-entity'
import { apiPost, apiPutMinimal } from 'src/api/ngcpAPI'

export async function createCustomerContact ({ commit }, data) {
    const res = await apiPost({ resource: 'customercontacts', data })
    return createdEntity('customercontacts', res)
}

export async function createSystemContact ({ commit }, data) {
    const res = await apiPost({ resource: 'systemcontacts', data })
    return createdEntity('systemcontacts', res)
}

export async function updateCustomerContact ({ commit }, data) {
    const resourceId = data.id
    delete data.id
    return apiPutMinimal({
        resource: 'customercontacts',
        resourceId,
        data
    })
}

export async function updateSystemContact ({ commit }, data) {
    const resourceId = data.id
    delete data.id
    return apiPutMinimal({
        resource: 'systemcontacts',
        resourceId,
        data
    })
}
