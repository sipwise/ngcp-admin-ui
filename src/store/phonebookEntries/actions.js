import { i18n } from 'boot/i18n'
import { apiPost, apiPostMinimal, apiPutMinimal } from 'src/api/ngcpAPI'
import { withUploadErrors } from 'src/helpers/upload-errors'

export async function uploadCsv (context, formData) {
    const config = {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    }
    const purgeExistingValue = formData?.purge_existing ? 'true' : 'false'
    let path = 'v2/resellers/phonebook'
    const payload = formDataPayload(formData)
    if (formData?.subscriber_id) {
        path = `v2/subscribers/${formData?.subscriber_id}/phonebook`
    } else if (formData?.customer_id) {
        path = `v2/customers/${formData?.customer_id}/phonebook`
    } else if (formData.reseller_id) {
        path = `v2/resellers/${formData?.reseller_id}/phonebook`
    }
    await withUploadErrors(() => apiPost({
        path: `${path}/?purge_existing=${purgeExistingValue}`,
        data: payload,
        config
    }), getCsvErrorLabel)
}

function getCsvErrorLabel (pointer) {
    const row = pointer?.match(/^\/(\d+)(\/|$)/)
    return row ? i18n.global.t('Line {line}:', { line: Number(row[1]) + 2 }) : null
}

function formDataPayload (payload) {
    const formData = new FormData()
    formData.append('file', payload.file)
    return formData
}

export async function createPhonebookEntry (context, payload) {
    let path = 'v2/resellers/phonebook'
    if (payload.subscriber_id) {
        path = `v2/subscribers/${payload.subscriber_id}/phonebook`
    } else if (payload.customer_id) {
        path = `v2/customers/${payload.customer_id}/phonebook`
    } else if (payload.reseller_id) {
        path = `v2/resellers/${payload.reseller_id}/phonebook`
    }
    await apiPostMinimal({
        resource: path,
        data: payload
    })
}

export async function updatePhonebookEntry (context, payload) {
    let path = 'v2/resellers/phonebook'
    if (payload.subscriber_id) {
        path = `v2/subscribers/${payload.subscriber_id}/phonebook`
    } else if (payload.customer_id) {
        path = `v2/customers/${payload.customer_id}/phonebook`
    } else if (payload.reseller_id) {
        path = `v2/resellers/${payload.reseller_id}/phonebook`
    }
    await apiPutMinimal({
        resource: path,
        resourceId: payload.id,
        data: payload
    })
}
