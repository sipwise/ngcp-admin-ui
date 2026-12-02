import { apiFetchEntity } from 'src/api/ngcpAPI'

export function idFromLocation (res) {
    // a v2 POST creating several items points Location to the collection, without an id
    return String(res?.headers?.location ?? '').match(/\/(\d+)\/?$/)?.[1] ?? null
}

export function entityFromBody (res) {
    const body = res?.data
    if (body?.id) {
        return body
    }
    const items = body?.data
    if (Array.isArray(items) && items.length === 1 && items[0]?.id) {
        return items[0]
    }
    return null
}

export async function fetchCreatedEntity (resource, res, config) {
    const bodyEntity = entityFromBody(res)
    const id = bodyEntity?.id ?? idFromLocation(res)
    if (!id) {
        return null
    }
    try {
        return await apiFetchEntity(resource, id, config)
    } catch (e) {
        return bodyEntity ?? { id: Number(id) }
    }
}

export async function createdEntity (resource, res, { expand } = {}) {
    const bodyEntity = entityFromBody(res)
    if (bodyEntity && !expand) {
        return bodyEntity
    }
    return fetchCreatedEntity(resource, res, expand ? { params: { expand } } : undefined)
}
