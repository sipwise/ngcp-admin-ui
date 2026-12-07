// Time set events of API v2 (v2/time-sets/:id/events): an iCalendar-like
// event with an optional recurrence rule. start/end/until are platform
// local date-times ('YYYY-MM-DD HH:mm:ss', no offset, no tz).

/**
 * The number (from 1, in file order) of the uploaded iCalendar event an API
 * v2 error pointer names, or null. eventsPointer is where the events sit in
 * the request: '' for an events upload ('/<index>/<field>'), '/events' for a
 * time set with a file ('/events/<index>/<field>').
 */
export function getTimeSetEventUploadErrorNumber (pointer, eventsPointer = '') {
    if (typeof pointer !== 'string' || !pointer.startsWith(`${eventsPointer}/`)) {
        return null
    }
    const index = pointer.slice(eventsPointer.length).match(/^\/(\d+)(?:\/|$)/)
    return index ? Number(index[1]) + 1 : null
}
