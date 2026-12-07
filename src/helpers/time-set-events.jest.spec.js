import { getTimeSetEventUploadErrorNumber } from 'src/helpers/time-set-events'

describe('getTimeSetEventUploadErrorNumber', () => {
    it('numbers the events of an events upload from 1', () => {
        expect(getTimeSetEventUploadErrorNumber('/0/byweekno')).toBe(1)
        expect(getTimeSetEventUploadErrorNumber('/12')).toBe(13)
    })

    it('numbers the events of a time set with a file', () => {
        expect(getTimeSetEventUploadErrorNumber('/events/1/bymonthday', '/events')).toBe(2)
        expect(getTimeSetEventUploadErrorNumber('/events/1', '/events')).toBe(2)
    })

    it('gives null for a pointer outside the events', () => {
        expect(getTimeSetEventUploadErrorNumber('/name', '/events')).toBeNull()
        expect(getTimeSetEventUploadErrorNumber('/events', '/events')).toBeNull()
        expect(getTimeSetEventUploadErrorNumber('/eventsx/1', '/events')).toBeNull()
        expect(getTimeSetEventUploadErrorNumber('/time_set_id')).toBeNull()
        expect(getTimeSetEventUploadErrorNumber('/1x/start')).toBeNull()
        expect(getTimeSetEventUploadErrorNumber(undefined)).toBeNull()
    })
})
