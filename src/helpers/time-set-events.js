// Time set events of API v2 (v2/time-sets/:id/events): an iCalendar-like
// event with an optional recurrence rule. start/end/until are platform
// local date-times ('YYYY-MM-DD HH:mm:ss', no offset, no tz).
//
// This file holds the event model: its fields, their checks and the form
// data. The recurrence engine is in time-set-event-rules.js, the texts in
// time-set-event-format.js.

export const TIME_SET_EVENT_DATETIME_FORMAT = 'YYYY-MM-DD HH:mm:ss'

export const TIME_SET_EVENT_FREQS = ['secondly', 'minutely', 'hourly', 'daily', 'weekly', 'monthly', 'yearly']

export const TIME_SET_EVENT_WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

const WORKING_DAYS = ['MO', 'TU', 'WE', 'TH', 'FR']

export const TIME_SET_EVENT_BY_LISTS = {
    bysecond: { min: 0, max: 59 },
    byminute: { min: 0, max: 59 },
    byhour: { min: 0, max: 23 },
    bymonthday: { min: 1, max: 31, signed: true },
    byyearday: { min: 1, max: 366, signed: true },
    byweekno: { min: 1, max: 53, signed: true },
    bymonth: { min: 1, max: 12 },
    bysetpos: { min: 1, max: 366, signed: true }
}

const BY_LIST_FIELDS = Object.keys(TIME_SET_EVENT_BY_LISTS)

export const TIME_SET_EVENT_BY_FIELDS = ['byday', ...BY_LIST_FIELDS]

export const TIME_SET_EVENT_DAY_START = '00:00:00'
export const TIME_SET_EVENT_DAY_END = '23:59:59'

// Same patterns as the API (ngcp-rest-api src/api/time-sets/events/event-rules.ts)
const DURATION_PATTERN = /^P(?:\d+W|\d+D(?:T(?:\d+H(?:\d+M(?:\d+S)?)?|\d+M(?:\d+S)?|\d+S))?|T(?:\d+H(?:\d+M(?:\d+S)?)?|\d+M(?:\d+S)?|\d+S))$/
const DURATION_PARTS_PATTERN = /^P(?:(\d+)W|(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?)$/
const BYDAY_PATTERN = /^(?:[+-]?(?:[1-9]|[1-4]\d|5[0-3]))?(?:MO|TU|WE|TH|FR|SA|SU)$/
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/

export const TIME_SET_EVENT_TIME_BY_LISTS = ['byhour', 'byminute', 'bysecond']

// Building blocks, also used by time-set-event-rules.js and
// time-set-event-format.js

export function isSet (value) {
    return value !== undefined && value !== null && value !== ''
}

export function splitList (value) {
    return isSet(value) ? String(value).split(',').filter((item) => item !== '') : []
}

function joinList (items) {
    return items && items.length ? items.join(',') : null
}

function toPositiveIntegerOrNull (value) {
    return isSet(value) ? Number(value) : null
}

export function splitDateTime (value) {
    if (!isSet(value)) {
        return { date: null, time: null }
    }
    const [date, time] = String(value).split(' ')
    return { date, time: time ?? null }
}

function isSameSet (items = [], otherItems = []) {
    return items.length === otherItems.length && items.every((item) => otherItems.includes(item))
}

export function isValidTimeSetEventDuration (value) {
    return !isSet(value) || DURATION_PATTERN.test(value)
}

export function isValidTimeSetEventByDay (items) {
    return (items ?? []).every((item) => BYDAY_PATTERN.test(item))
}

export function isValidTimeSetEventByList (items, { min, max, signed = false }) {
    return (items ?? []).every((item) => {
        if (!(signed ? /^[+-]?\d+$/ : /^\d+$/).test(String(item))) {
            return false
        }
        const value = Math.abs(Number(item))
        return value >= min && value <= max
    })
}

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

/**
 * A value typed into one of the by lists, written the way the API stores it
 * (1mo → 1MO, +3 → 3, 03 → 3); null when the list does not accept it
 */
export function toTimeSetEventByValue (field, text) {
    const value = String(text ?? '').trim().toUpperCase()
    if (field === 'byday') {
        return value && isValidTimeSetEventByDay([value]) ? value.replace(/^\+/, '') : null
    }
    const limits = TIME_SET_EVENT_BY_LISTS[field]
    if (!limits || !value || !isValidTimeSetEventByList([value], limits)) {
        return null
    }
    return String(Number(value))
}

export function addTimeSetEventByValue (values, field, text) {
    const value = toTimeSetEventByValue(field, text)
    if (value === null) {
        return null
    }
    const list = values ?? []
    return list.includes(value) ? [...list] : [...list, value]
}

export function isValidTimeSetEventDate (value) {
    const match = DATE_PATTERN.exec(value ?? '')
    if (!match) {
        return false
    }
    const [year, month, day] = match.slice(1).map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

export function isValidTimeSetEventTime (value) {
    return TIME_PATTERN.test(value ?? '')
}

/**
 * Local date-times share one fixed format, so they compare as strings
 */
export function isTimeSetEventEndBeforeStart ({ start, end }) {
    return isSet(start) && isSet(end) && end < start
}

/**
 * What a recurrence rule can be derived from: the weekday of the date, its
 * day and month, which of its weekdays in the month it is (1 to 5) and
 * whether it is the last one of them.
 */
export function getTimeSetEventDateInfo (value) {
    if (!isValidTimeSetEventDate(value)) {
        return null
    }
    const [year, month, day] = value.split('-').map(Number)
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
    const sundayBasedWeekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
    return {
        weekday: TIME_SET_EVENT_WEEKDAYS[(sundayBasedWeekday + 6) % 7],
        day,
        month,
        position: Math.ceil(day / 7),
        isLast: day + 7 > daysInMonth
    }
}

/**
 * How a monthly rule picks its day, relative to the start date: the same day
 * of the month, the same nth weekday, the same last weekday, the last day.
 */
export const TIME_SET_EVENT_MONTHLY_MODES = ['day', 'weekday', 'lastWeekday', 'lastDay']

function getMonthlyModeRule (mode, info) {
    switch (mode) {
        case 'day':
            return { bymonthday: [String(info.day)] }
        case 'weekday':
            return info.position <= 4 ? { byday: [`${info.position}${info.weekday}`] } : null
        case 'lastWeekday':
            return info.isLast ? { byday: [`-1${info.weekday}`] } : null
        case 'lastDay':
            return { bymonthday: ['-1'] }
        default:
            return null
    }
}

export function getTimeSetEventMonthlyModes (startDate) {
    const info = getTimeSetEventDateInfo(startDate)
    return info ? TIME_SET_EVENT_MONTHLY_MODES.filter((mode) => getMonthlyModeRule(mode, info)) : []
}

/**
 * The repeat choices offered for a start date: one select covers the common
 * rules, anything else is a 'custom' rule
 */
export const TIME_SET_EVENT_PRESETS = [
    'none',
    'daily',
    'weekdays',
    'weekly',
    'monthlyDay',
    'monthlyWeekday',
    'monthlyLastWeekday',
    'yearly'
]

function getPresetRule (preset, info) {
    switch (preset) {
        case 'none':
            return { freq: null }
        case 'daily':
            return { freq: 'daily' }
        case 'weekdays':
            return { freq: 'weekly', byday: [...WORKING_DAYS] }
        case 'weekly':
            return info ? { freq: 'weekly', byday: [info.weekday] } : null
        case 'monthlyDay':
        case 'monthlyWeekday':
        case 'monthlyLastWeekday': {
            const mode = { monthlyDay: 'day', monthlyWeekday: 'weekday', monthlyLastWeekday: 'lastWeekday' }[preset]
            const rule = info ? getMonthlyModeRule(mode, info) : null
            return rule ? { freq: 'monthly', ...rule } : null
        }
        case 'yearly':
            return info ? { freq: 'yearly', bymonth: [String(info.month)], bymonthday: [String(info.day)] } : null
        default:
            return null
    }
}

export function getTimeSetEventPresets (startDate) {
    const info = getTimeSetEventDateInfo(startDate)
    return TIME_SET_EVENT_PRESETS.filter((preset) => getPresetRule(preset, info))
}

// The form fields to set for a rule: everything a rule does not name is
// cleared, so no hidden by list survives a new choice
function toRulePatch (rule) {
    const patch = {}
    TIME_SET_EVENT_BY_FIELDS.forEach((field) => {
        patch[field] = rule[field] ?? []
    })
    return patch
}

export function getTimeSetEventPresetPatch (preset, startDate) {
    const rule = getPresetRule(preset, getTimeSetEventDateInfo(startDate))
    if (!rule) {
        return null
    }
    return { freq: rule.freq, interval: null, wkst: null, ...toRulePatch(rule) }
}

function hasOnlyByFields (formData, fields) {
    return TIME_SET_EVENT_BY_FIELDS.every((field) => fields.includes(field) || !formData[field]?.length)
}

function matchesByFields (formData, rule) {
    return TIME_SET_EVENT_BY_FIELDS.every((field) => isSameSet(formData[field] ?? [], rule[field] ?? []))
}

export function detectTimeSetEventPreset (formData, startDate) {
    if (!isSet(formData.freq)) {
        return 'none'
    }
    const isPlainRule = (!isSet(formData.interval) || Number(formData.interval) === 1) && !isSet(formData.wkst)
    const info = getTimeSetEventDateInfo(startDate)
    const preset = isPlainRule && TIME_SET_EVENT_PRESETS.find((item) => {
        if (item === 'weekly') {
            return isWeeklyOnDays(formData)
        }
        const rule = getPresetRule(item, info)
        return rule && rule.freq === formData.freq && matchesByFields(formData, rule)
    })
    return preset || 'custom'
}

// 'weekly' covers any set of weekdays: the preset starts with the weekday of
// the start date and the form lets the user pick more
function isWeeklyOnDays (formData) {
    const days = formData.byday ?? []
    return formData.freq === 'weekly' && hasOnlyByFields(formData, ['byday']) && days.length > 0 &&
        days.every((item) => TIME_SET_EVENT_WEEKDAYS.includes(item))
}

export function detectTimeSetEventMonthlyMode (formData, startDate) {
    const info = getTimeSetEventDateInfo(startDate)
    if (!info) {
        return null
    }
    return TIME_SET_EVENT_MONTHLY_MODES.find((mode) => {
        const rule = getMonthlyModeRule(mode, info)
        return rule && matchesByFields(formData, rule)
    }) ?? null
}

export function getTimeSetEventMonthlyModePatch (mode, startDate) {
    const info = getTimeSetEventDateInfo(startDate)
    const rule = info ? getMonthlyModeRule(mode, info) : null
    return rule ? toRulePatch(rule) : null
}

function getYearlyRule (info) {
    return { bymonth: [String(info.month)], bymonthday: [String(info.day)] }
}

/**
 * The by lists a frequency starts with when it is picked in the custom rule
 */
export function getTimeSetEventFreqPatch (freq, startDate) {
    const info = getTimeSetEventDateInfo(startDate)
    if (!info) {
        return { freq, ...toRulePatch({}) }
    }
    switch (freq) {
        case 'weekly':
            return { freq, ...toRulePatch({ byday: [info.weekday] }) }
        case 'monthly':
            return { freq, ...toRulePatch(getMonthlyModeRule('day', info)) }
        case 'yearly':
            return { freq, ...toRulePatch(getYearlyRule(info)) }
        default:
            return { freq, ...toRulePatch({}) }
    }
}

/**
 * Whether the guided controls can show the whole rule; otherwise the form
 * opens its expert fields
 */
export function isTimeSetEventRuleGuided (formData, startDate) {
    if (!isSet(formData.freq)) {
        return true
    }
    if (isSet(formData.wkst)) {
        return false
    }
    const info = getTimeSetEventDateInfo(startDate)
    switch (formData.freq) {
        case 'weekly':
            return hasOnlyByFields(formData, ['byday']) &&
                (formData.byday ?? []).every((item) => TIME_SET_EVENT_WEEKDAYS.includes(item))
        case 'monthly':
            return hasOnlyByFields(formData, []) || !!detectTimeSetEventMonthlyMode(formData, startDate)
        case 'yearly':
            return hasOnlyByFields(formData, []) || (!!info && matchesByFields(formData, getYearlyRule(info)))
        default:
            return hasOnlyByFields(formData, [])
    }
}

/**
 * The by lists that follow a new start date: a rule built from the old start
 * date (its weekday, its day of the month, ...) moves with it. Returns null
 * when the rule does not depend on the start date.
 */
export function rebaseTimeSetEventRule (formData, oldDate, newDate) {
    const oldInfo = getTimeSetEventDateInfo(oldDate)
    const newInfo = getTimeSetEventDateInfo(newDate)
    if (!oldInfo || !newInfo || !isSet(formData.freq)) {
        return null
    }
    switch (formData.freq) {
        case 'weekly':
            return matchesByFields(formData, { byday: [oldInfo.weekday] })
                ? toRulePatch({ byday: [newInfo.weekday] })
                : null
        case 'monthly': {
            const mode = detectTimeSetEventMonthlyMode(formData, oldDate)
            if (!mode || mode === 'lastDay') {
                return null
            }
            return toRulePatch(getMonthlyModeRule(mode, newInfo) ?? getMonthlyModeRule('day', newInfo))
        }
        case 'yearly':
            return matchesByFields(formData, getYearlyRule(oldInfo)) ? toRulePatch(getYearlyRule(newInfo)) : null
        default:
            return null
    }
}

/**
 * An iCal duration as days, hours, minutes and seconds; weeks count as 7 days.
 * null when there is no valid duration.
 */
export function parseTimeSetEventDuration (value) {
    const match = isSet(value) && isValidTimeSetEventDuration(value) ? DURATION_PARTS_PATTERN.exec(value) : null
    if (!match) {
        return null
    }
    const [weeks, days, hours, minutes, seconds] = match.slice(1).map((item) => Number(item ?? 0))
    return { days: weeks * 7 + days, hours, minutes, seconds }
}

/**
 * The iCal duration of days, hours, minutes and seconds, in the form the API
 * accepts: the time units between the first and the last one set are all
 * written, e.g. PT1H0M30S. null when the parts are not whole numbers of 0 or
 * more, or add up to nothing.
 */
export function toTimeSetEventDuration ({ days, hours, minutes, seconds }) {
    const amounts = [days, hours, minutes, seconds].map((item) => (isSet(item) ? Number(item) : 0))
    if (amounts.some((item) => !Number.isInteger(item) || item < 0) || amounts.every((item) => item === 0)) {
        return null
    }
    const [dayAmount, ...timeAmounts] = amounts
    const first = timeAmounts.findIndex((item) => item > 0)
    const last = timeAmounts.findLastIndex((item) => item > 0)
    const timeText = first < 0
        ? ''
        : `T${['H', 'M', 'S'].slice(first, last + 1).map((unit, index) => `${timeAmounts[first + index]}${unit}`).join('')}`
    return `P${dayAmount ? `${dayAmount}D` : ''}${timeText}`
}

export function toTotalSeconds ({ days = 0, hours = 0, minutes = 0, seconds = 0 }) {
    return ((days * 24 + hours) * 60 + minutes) * 60 + seconds
}

export function splitSeconds (total) {
    return {
        days: Math.floor(total / 86400),
        hours: Math.floor((total % 86400) / 3600),
        minutes: Math.floor((total % 3600) / 60),
        seconds: total % 60
    }
}

// The form keeps an unused part empty rather than 0, and every part within
// its unit: PT90M opens as 1 hour 30 minutes
function toDurationFields (value) {
    const parts = value ? splitSeconds(toTotalSeconds(value)) : null
    const field = (amount) => amount || null
    return {
        durationDays: field(parts?.days),
        durationHours: field(parts?.hours),
        durationMinutes: field(parts?.minutes),
        durationSeconds: field(parts?.seconds)
    }
}

function fromDurationFields (formData) {
    return {
        days: formData.durationDays,
        hours: formData.durationHours,
        minutes: formData.durationMinutes,
        seconds: formData.durationSeconds
    }
}

/**
 * An event that covers whole days: from the start of its first day to the
 * end of its last one
 */
export function isTimeSetEventAllDay (formData) {
    return formData.endMode === 'end' && formData.startTime === TIME_SET_EVENT_DAY_START &&
        formData.endTime === TIME_SET_EVENT_DAY_END
}

export function toSeconds (date, time) {
    if (!isValidTimeSetEventDate(date) || !isValidTimeSetEventTime(time)) {
        return null
    }
    const [year, month, day] = date.split('-').map(Number)
    const [hours, minutes, seconds] = time.split(':').map(Number)
    return Date.UTC(year, month - 1, day, hours, minutes, seconds) / 1000
}

export function fromSeconds (value) {
    const text = new Date(value * 1000).toISOString()
    return { date: text.slice(0, 10), time: text.slice(11, 19) }
}

/**
 * Switching from the end time to a duration: the duration fields that keep
 * the same window. null when the window is not complete.
 */
export function getTimeSetEventDurationPatch (formData) {
    const start = toSeconds(formData.startDate, formData.startTime)
    const end = toSeconds(formData.multiDay ? formData.endDate : formData.startDate, formData.endTime)
    if (start === null || end === null || end <= start) {
        return null
    }
    return toDurationFields(splitSeconds(end - start))
}

/**
 * Switching from a duration to the end time: the end that keeps the same
 * window. null when the start or the duration is not complete.
 */
export function getTimeSetEventEndPatch (formData) {
    const start = toSeconds(formData.startDate, formData.startTime)
    const parts = parseTimeSetEventDuration(toTimeSetEventDuration(fromDurationFields(formData)))
    if (start === null || !parts) {
        return null
    }
    const end = fromSeconds(start + toTotalSeconds(parts))
    return { endDate: end.date, endTime: end.time, multiDay: end.date !== formData.startDate }
}

export function toTimeSetEventFormData (event = {}) {
    const start = splitDateTime(event.start)
    const end = splitDateTime(event.end)
    const until = splitDateTime(event.until)
    const formData = {
        comment: event.comment ?? '',
        startDate: start.date,
        startTime: start.time,
        endMode: isSet(event.duration) ? 'duration' : 'end',
        multiDay: isSet(end.date) && end.date !== start.date,
        endDate: end.date ?? start.date,
        endTime: end.time,
        ...toDurationFields(parseTimeSetEventDuration(event.duration)),
        freq: event.freq ?? null,
        interval: event.interval ?? null,
        stopMode: 'never',
        // the form only shows the date of until: an existing until keeps its
        // time, a new one includes the whole day
        untilDate: until.date,
        untilTime: until.time ?? TIME_SET_EVENT_DAY_END,
        count: event.count ?? null,
        wkst: event.wkst ?? null
    }
    if (isSet(event.until)) {
        formData.stopMode = 'until'
    } else if (isSet(event.count)) {
        formData.stopMode = 'count'
    }
    TIME_SET_EVENT_BY_FIELDS.forEach((field) => {
        formData[field] = splitList(event[field])
    })
    return formData
}

function getEnd (formData) {
    if (formData.endMode !== 'end' || !isSet(formData.endTime)) {
        return null
    }
    const date = formData.multiDay ? formData.endDate : formData.startDate
    return isSet(date) ? `${date} ${formData.endTime}` : null
}

/**
 * The full body of an event, for POST and PUT. PUT replaces the whole
 * event, so every field is sent and anything not in use is null.
 */
export function toTimeSetEventPayload (formData) {
    const hasFreq = isSet(formData.freq)
    const hasUntil = hasFreq && formData.stopMode === 'until' && isSet(formData.untilDate)
    const payload = {
        start: `${formData.startDate} ${formData.startTime}`,
        end: getEnd(formData),
        duration: formData.endMode === 'duration' ? toTimeSetEventDuration(fromDurationFields(formData)) : null,
        freq: hasFreq ? formData.freq : null,
        interval: hasFreq ? toPositiveIntegerOrNull(formData.interval) : null,
        until: hasUntil ? `${formData.untilDate} ${formData.untilTime ?? TIME_SET_EVENT_DAY_END}` : null,
        count: hasFreq && formData.stopMode === 'count' ? toPositiveIntegerOrNull(formData.count) : null,
        byday: hasFreq ? joinList(formData.byday) : null,
        wkst: hasFreq && isSet(formData.wkst) ? formData.wkst : null,
        comment: isSet(formData.comment?.trim()) ? formData.comment.trim() : null
    }
    BY_LIST_FIELDS.forEach((field) => {
        payload[field] = hasFreq ? joinList(formData[field]) : null
    })
    return payload
}

/**
 * The end of one occurrence in seconds, from end or duration; null when it is
 * missing, incomplete or before the start
 */
export function getEndSeconds (event, startSeconds) {
    let endSeconds = null
    if (isSet(event.duration)) {
        const parts = parseTimeSetEventDuration(event.duration)
        endSeconds = parts ? startSeconds + toTotalSeconds(parts) : null
    } else if (isSet(event.end)) {
        const end = splitDateTime(event.end)
        endSeconds = toSeconds(end.date, end.time)
    }
    return endSeconds !== null && endSeconds >= startSeconds ? endSeconds : null
}

/**
 * Moving the start keeps the length of the occurrence
 */
export function getTimeSetEventMoveStartPatch (formData, value) {
    const next = splitDateTime(value)
    const patch = { startDate: next.date, startTime: next.time }
    const start = toSeconds(formData.startDate, formData.startTime)
    const end = formData.endMode === 'end'
        ? toSeconds(formData.multiDay ? formData.endDate : formData.startDate, formData.endTime)
        : null
    if (start === null || end === null || end < start) {
        return patch
    }
    const nextEnd = fromSeconds(toSeconds(next.date, next.time) + end - start)
    return { ...patch, endDate: nextEnd.date, endTime: nextEnd.time, multiDay: nextEnd.date !== next.date }
}
