jest.mock('boot/i18n', () => ({
    i18n: {
        global: {
            t: (key, params = {}) => key.replace(/\{(\w+)\}/g, (match, name) => params[name])
        }
    }
}))

import { handleRequestError } from 'src/api/common'
import {
    apiGet,
    apiPatchField,
    apiPost,
    apiPut
} from 'src/api/ngcpAPI'
import { isErrorNotHandled } from 'src/helpers/errorHandling'
import { showGlobalErrorHtml } from 'src/helpers/ui'
import {
    createTimeSet,
    updateTimeSet,
    uploadTimeSetEvents
} from 'src/store/timeSets/actions'

jest.mock('src/api/ngcpAPI', () => ({
    apiDownloadFile: jest.fn(),
    apiGet: jest.fn(),
    apiGetList: jest.fn(),
    apiPatchField: jest.fn(),
    apiPost: jest.fn(),
    apiPut: jest.fn()
}))
jest.mock('src/helpers/ui', () => ({
    ...jest.requireActual('src/helpers/ui'),
    showGlobalErrorHtml: jest.fn()
}))

function contextFor ({ isReseller = false } = {}) {
    return { rootGetters: { 'user/isReseller': isReseller } }
}

// a 422 as the API sends it, through the same error handling as a real request
function rejectWithApiError (apiFn, errors) {
    const err = new Error('Request failed with status code 422')
    err.response = { status: 422, data: { code: 422, message: 'Validation failed', errorCode: 'VALIDATION_FAILED', errors } }
    apiFn.mockImplementation(() => Promise.reject(err).catch(handleRequestError))
}

async function getError (promise) {
    try {
        await promise
    } catch (err) {
        return err
    }
    throw new Error('the action did not fail')
}

function formDataEntries (formData) {
    return Object.fromEntries(formData.entries())
}

describe('timeSets actions', () => {
    beforeEach(() => {
        jest.clearAllMocks()
    })

    describe('updateTimeSet', () => {
        it('patches the name without a file, so the events are kept', async () => {
            await updateTimeSet(contextFor(), { id: 7, name: 'office', reseller_id: 1 })
            expect(apiPut).not.toHaveBeenCalled()
            expect(apiPatchField).toHaveBeenCalledWith('v2/time-sets/7', [
                { op: 'replace', path: '/name', value: 'office' },
                { op: 'replace', path: '/reseller_id', value: 1 }
            ])
        })
    })

    describe('uploadTimeSetEvents', () => {
        const file = new Blob(['BEGIN:VCALENDAR'])

        it('fetches the time set again before every purge, so a rename is not undone', async () => {
            apiGet
                .mockResolvedValueOnce({ data: { id: 7, name: 'office', reseller_id: 1 } })
                .mockResolvedValueOnce({ data: { id: 7, name: 'renamed', reseller_id: 1 } })

            await uploadTimeSetEvents(contextFor(), { timeSetId: 7, file, purgeExisting: true })
            await uploadTimeSetEvents(contextFor(), { timeSetId: 7, file, purgeExisting: true })

            expect(apiGet).toHaveBeenCalledTimes(2)
            expect(apiPost).not.toHaveBeenCalled()
            expect(apiPut.mock.calls[0][0].path).toBe('v2/time-sets/7')
            expect(formDataEntries(apiPut.mock.calls[0][0].data)).toMatchObject({ name: 'office', reseller_id: '1' })
            expect(formDataEntries(apiPut.mock.calls[1][0].data)).toMatchObject({ name: 'renamed', reseller_id: '1' })
        })

        it('never sends reseller_id for a reseller admin, which the API rejects', async () => {
            apiGet.mockResolvedValueOnce({ data: { id: 7, name: 'office', reseller_id: 1 } })
            await uploadTimeSetEvents(contextFor({ isReseller: true }), { timeSetId: 7, file, purgeExisting: true })
            const data = apiPut.mock.calls[0][0].data
            expect(data.get('name')).toBe('office')
            expect(data.has('reseller_id')).toBe(false)
        })
    })

    describe('iCalendar upload errors', () => {
        const file = new Blob(['BEGIN:VCALENDAR'])

        beforeEach(() => {
            apiPost.mockReset()
            apiPut.mockReset()
            showGlobalErrorHtml.mockClear()
        })

        it('names the event of each failure of an events upload', async () => {
            rejectWithApiError(apiPost, [
                { pointer: '/1/byweekno', code: 'EVENT_BYWEEKNO_FREQ', message: 'byweekno requires freq yearly' },
                { pointer: '/3/count', code: 'EVENT_UNTIL_AND_COUNT', message: 'until and count are mutually exclusive' }
            ])
            const err = await getError(uploadTimeSetEvents(contextFor(), { timeSetId: 7, file, purgeExisting: false }))
            const text = 'Validation failed:\nEvent 2: Byweekno requires freq yearly\nEvent 4: Until and count are mutually exclusive'
            expect(err.message).toBe(text)
            expect(showGlobalErrorHtml).toHaveBeenCalledWith(
                'Validation failed:<br><b>Event 2:</b> Byweekno requires freq yearly<br><b>Event 4:</b> Until and count are mutually exclusive',
                text
            )
            expect(isErrorNotHandled(err)).toBeFalsy()
        })

        it('names the event of a failure when the file replaces the events of the time set', async () => {
            apiGet.mockResolvedValueOnce({ data: { id: 7, name: 'office', reseller_id: 1 } })
            rejectWithApiError(apiPut, [
                { pointer: '/events/0/bymonthday', code: 'EVENT_BYMONTHDAY_FREQ', message: 'bymonthday is not allowed with freq weekly' }
            ])
            const err = await getError(uploadTimeSetEvents(contextFor(), { timeSetId: 7, file, purgeExisting: true }))
            expect(err.message).toBe('Validation failed:\nEvent 1: Bymonthday is not allowed with freq weekly')
        })

        it('names the event when a new time set comes with a file, and leaves other failures without one', async () => {
            rejectWithApiError(apiPost, [
                { pointer: '/name', code: 'isNotEmpty', message: 'name should not be empty' },
                { pointer: '/events/2/byday', code: 'EVENT_BYDAY_ORDINAL', message: 'weekdays with an ordinal in byday require freq monthly' }
            ])
            const err = await getError(createTimeSet(contextFor(), { name: '', calendarfile: file }))
            expect(err.message).toBe('Validation failed:\nName should not be empty\nEvent 3: Weekdays with an ordinal in byday require freq monthly')
        })

        it('leaves the errors of a time set without a file to the global handling', async () => {
            rejectWithApiError(apiPost, [{ pointer: '/name', code: 'isNotEmpty', message: 'name should not be empty' }])
            const err = await getError(createTimeSet(contextFor(), { name: '' }))
            expect(showGlobalErrorHtml).not.toHaveBeenCalled()
            expect(isErrorNotHandled(err)).toBeTruthy()
        })
    })
})
