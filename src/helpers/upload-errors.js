import { markErrorAsHandled } from 'src/helpers/errorHandling'
import { capitalizeFirstLetter, getApiErrorSummary } from 'src/helpers/http-error'
import { escapeHtml, showGlobalErrorHtml } from 'src/helpers/ui'

// Shows the errors[] of an API v2 error body one per line, each after the
// label getLabel(pointer) gives in bold (none when it gives null), and
// returns a handled error with the same text
export function showUploadErrors (data, getLabel) {
    const summary = getApiErrorSummary(data)
    const lines = [
        ...(summary ? [{ label: null, message: `${summary}:` }] : []),
        ...data.errors.map(({ pointer, message }) => ({
            label: getLabel(pointer),
            message: capitalizeFirstLetter(message)
        }))
    ]
    const text = lines.map(({ label, message }) => (label ? `${label} ${message}` : message)).join('\n')
    const html = lines
        .map(({ label, message }) => (label ? `<b>${escapeHtml(label)}</b> ${escapeHtml(message)}` : escapeHtml(message)))
        .join('<br>')
    showGlobalErrorHtml(html, text)
    const error = new Error(text)
    markErrorAsHandled(error)
    return error
}

// Runs an upload request; when the API answers with errors[], shows them
// with showUploadErrors and throws the handled error instead
export async function withUploadErrors (request, getLabel) {
    try {
        return await request()
    } catch (err) {
        const data = err.response?.data
        if (data?.errors?.length > 0) {
            // handleRequestError replaced data.message with the joined errors
            throw showUploadErrors({ ...data, message: err.apiMessage }, getLabel)
        }
        throw err
    }
}
