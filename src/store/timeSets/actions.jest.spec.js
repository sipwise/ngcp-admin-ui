jest.mock('boot/i18n', () => ({
    i18n: {
        global: {
            t: (key, params = {}) => key.replace(/\{(\w+)\}/g, (match, name) => params[name])
        }
    }
}))

import { handleRequestError } from 'src/api/common'
import {
    apiPatchField,
    apiPost,
    apiPut
} from 'src/api/ngcpAPI'
import { isErrorNotHandled } from 'src/helpers/errorHandling'
import { showGlobalErrorHtml } from 'src/helpers/ui'
import {
    createTimeSet,
    updateTimeSet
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

    describe('iCalendar upload errors', () => {
        const file = new Blob(['BEGIN:VCALENDAR'])

        beforeEach(() => {
            apiPost.mockReset()
            apiPut.mockReset()
            showGlobalErrorHtml.mockClear()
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
