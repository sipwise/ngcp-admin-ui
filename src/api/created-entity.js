import { apiFetchEntity } from 'src/api/ngcpAPI'

export function idFromLocation (res) {
    return String(res?.headers?.location ?? '').split('/').pop() || null
}

export async function fetchCreatedEntity (resource, res) {
    const id = idFromLocation(res)
    if (!id) {
        return null
    }
    try {
        return await apiFetchEntity(resource, id)
    } catch (e) {
        return { id: Number(id) }
    }
}

/**
 * Entity created by a POST: the response body when it carries the representation
 * (Prefer: return=representation), otherwise fetched through the Location header.
 */
export async function createdEntity (resource, res) {
    if (res?.data?.id) {
        return res.data
    }
    return fetchCreatedEntity(resource, res)
}
