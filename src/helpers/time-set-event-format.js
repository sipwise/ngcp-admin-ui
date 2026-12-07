import { hasTimeSetEventRuleTimes } from 'src/helpers/time-set-event-rules'
import {
    TIME_SET_EVENT_DAY_END,
    TIME_SET_EVENT_DAY_START,
    TIME_SET_EVENT_TIME_BY_LISTS,
    TIME_SET_EVENT_WEEKDAYS,
    fromSeconds,
    getEndSeconds,
    isSet,
    isValidTimeSetEventTime,
    parseTimeSetEventDuration,
    splitDateTime,
    splitList,
    splitSeconds,
    toSeconds,
    toTotalSeconds
} from 'src/helpers/time-set-events'

/**
 * A duration in words, each unit within its range: PT90M → 1 hour 30 minutes
 */
export function formatTimeSetEventDuration (value, t) {
    const parts = parseTimeSetEventDuration(value)
    return parts ? formatSeconds(toTotalSeconds(parts), t) : (value ?? '')
}

function formatSeconds (total, t) {
    const parts = splitSeconds(total)
    const texts = []
    if (parts.days) {
        const text = t('{count} day | {count} days', parts.days)
        texts.push(text)
    }
    if (parts.hours) {
        const text = t('{count} hour | {count} hours', parts.hours)
        texts.push(text)
    }
    if (parts.minutes) {
        const text = t('{count} minute | {count} minutes', parts.minutes)
        texts.push(text)
    }
    if (parts.seconds) {
        const text = t('{count} second | {count} seconds', parts.seconds)
        texts.push(text)
    }
    return texts.join(' ')
}

export function getTimeSetEventWeekdayNames (t) {
    return [
        t('Monday'),
        t('Tuesday'),
        t('Wednesday'),
        t('Thursday'),
        t('Friday'),
        t('Saturday'),
        t('Sunday')
    ]
}

/**
 * 'MO' → Monday, '1MO' → first Monday, '-1FR' → last Friday
 */
export function formatTimeSetEventByDay (item, t) {
    const [, position = '', weekday] = /^([+-]?\d+)?([A-Z]{2})$/.exec(item) ?? []
    const name = getTimeSetEventWeekdayNames(t)[TIME_SET_EVENT_WEEKDAYS.indexOf(weekday)]
    if (!name) {
        return item
    }
    switch (Number(position)) {
        case 0:
            return name
        case 1:
            return t('first {weekday}', { weekday: name })
        case 2:
            return t('second {weekday}', { weekday: name })
        case 3:
            return t('third {weekday}', { weekday: name })
        case 4:
            return t('fourth {weekday}', { weekday: name })
        case -1:
            return t('last {weekday}', { weekday: name })
        default:
            return `${position} ${name}`
    }
}

function getFreqText (freq, interval, t) {
    const every = Number(interval) > 1 ? Number(interval) : null
    switch (freq) {
        case 'secondly':
            return every ? t('Every {count} seconds', { count: every }) : t('Every second')
        case 'minutely':
            return every ? t('Every {count} minutes', { count: every }) : t('Every minute')
        case 'hourly':
            return every ? t('Every {count} hours', { count: every }) : t('Every hour')
        case 'daily':
            return every ? t('Every {count} days', { count: every }) : t('Every day')
        case 'weekly':
            return every ? t('Every {count} weeks', { count: every }) : t('Every week')
        case 'monthly':
            return every ? t('Every {count} months', { count: every }) : t('Every month')
        case 'yearly':
            return every ? t('Every {count} years', { count: every }) : t('Every year')
        default:
            return freq
    }
}

// 'a, b and c' in the language of the UI
function formatList (items, locale) {
    return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(items)
}

function isMonth (value) {
    return Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 12
}

function formatMonth (month, locale) {
    return new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2000, month - 1, 1))
}

function formatDayOfMonth (month, day, locale) {
    return new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', timeZone: 'UTC' })
        .format(Date.UTC(2000, month - 1, day))
}

// weekdays in a row read as a range: Monday–Friday
function formatByDays (items, t, locale) {
    const names = getTimeSetEventWeekdayNames(t)
    if (items.every((item) => TIME_SET_EVENT_WEEKDAYS.includes(item))) {
        const indexes = items.map((item) => TIME_SET_EVENT_WEEKDAYS.indexOf(item)).sort((a, b) => a - b)
        const isRange = indexes.length >= 3 && indexes.every((value, index) => index === 0 || value === indexes[index - 1] + 1)
        const days = isRange
            ? `${names[indexes[0]]}–${names[indexes[indexes.length - 1]]}`
            : formatList(indexes.map((index) => names[index]), locale)
        return t('on {list}', { list: days })
    }
    const days = formatList(items.map((item) => formatTimeSetEventByDay(item, t)), locale)
    return t('on the {list}', { list: days })
}

// 'of the month' only when the rule does not already say month
function formatByMonthDays (items, freq, t, locale) {
    const list = formatList(items, locale)
    const isLastDay = items.length === 1 && items[0] === '-1'
    if (freq === 'monthly') {
        if (isLastDay) {
            return t('on the last day')
        }
        return items.length === 1 ? t('on day {day}', { day: list }) : t('on days {list}', { list })
    }
    if (isLastDay) {
        return t('on the last day of the month')
    }
    return items.length === 1 ? t('on day {day} of the month', { day: list }) : t('on days {list} of the month', { list })
}

function formatBySetPos (items, t, locale) {
    if (items.length === 1 && items[0] === '1') {
        return t('only the first one')
    }
    if (items.length === 1 && items[0] === '-1') {
        return t('only the last one')
    }
    const list = formatList(items, locale)
    return items.length === 1 ? t('only occurrence {list}', { list }) : t('only occurrences {list}', { list })
}

const BY_LIST_TEXTS = {
    byyearday: (list, count, t) => (count === 1 ? t('on day {list} of the year', { list }) : t('on days {list} of the year', { list })),
    byweekno: (list, count, t) => (count === 1 ? t('in week {list} of the year', { list }) : t('in weeks {list} of the year', { list })),
    byhour: (list, count, t) => (count === 1 ? t('at hour {list}', { list }) : t('at hours {list}', { list })),
    byminute: (list, count, t) => (count === 1 ? t('at minute {list}', { list }) : t('at minutes {list}', { list })),
    bysecond: (list, count, t) => (count === 1 ? t('at second {list}', { list }) : t('at seconds {list}', { list }))
}

function formatUntil (value, t) {
    const until = splitDateTime(value)
    const date = until.time === TIME_SET_EVENT_DAY_END || !isSet(until.time)
        ? until.date
        : `${until.date} ${formatTime(until.time)}`
    return t('until {date}', { date })
}

// 3,1,-1,-3 → 1,3,-3,-1: counted from the start first, then from the end
function sortByList (items) {
    const isFromEnd = (item) => Number(item) < 0
    return [...items].sort((a, b) => (isFromEnd(a) - isFromEnd(b)) || (Number(a) - Number(b)))
}

const MAX_RULE_TIMES = 6

// For the "Repeat" text: turns byhour/byminute/bysecond into the clock times
// the event really starts at, so it reads 'at 09:30' instead of 'at hour 9'.
// What the rule leaves out comes from the start time:
// start 08:30 + byhour 9,17 → 09:30 and 17:30.
// null (show the lists as they are) when the rule sets no hours, minutes or
// seconds, repeats hourly or more often, or gives more than 6 times.
function getRuleTimes (event) {
    const start = splitDateTime(event.start)
    if (!hasTimeSetEventRuleTimes(event) || !['daily', 'weekly', 'monthly', 'yearly'].includes(event.freq) ||
        !isValidTimeSetEventTime(start.time)) {
        return null
    }
    const startParts = start.time.split(':')
    const lists = TIME_SET_EVENT_TIME_BY_LISTS.map((field, index) => {
        const items = sortByList(splitList(event[field]))
        return items.length ? items : [startParts[index]]
    })
    const times = lists[0].flatMap((hour) => lists[1].flatMap((minute) => lists[2].map((second) =>
        [hour, minute, second].map((item) => String(item).padStart(2, '0')).join(':'))))
    return times.length <= MAX_RULE_TIMES ? times : null
}

/**
 * Turns a time set event's recurrence rule (RFC 5545-style fields) into one
 * readable sentence, e.g. 'Every week on Monday–Friday, at 09:00, 10 times'.
 * One phrase per condition, from the biggest unit to the smallest.
 *
 * withEnd: false leaves out the until/count part.
 */
export function formatTimeSetEventRule (event, t, locale = 'en', { withEnd = true } = {}) {
    if (!isSet(event?.freq)) {
        return t('Once')
    }
    const items = (field) => (field === 'byday' ? splitList(event[field]) : sortByList(splitList(event[field])))
    const months = items('bymonth')
    const monthDays = items('bymonthday')
    const words = []
    const isDayOfYear = event.freq === 'yearly' && months.length === 1 && isMonth(months[0]) &&
        monthDays.length === 1 && Number(monthDays[0]) >= 1
    if (isDayOfYear) {
        // yearly with one month and one day: a single date, 'on December 25'
        const dateText = t('on {date}', { date: formatDayOfMonth(Number(months[0]), Number(monthDays[0]), locale) })
        words.push(dateText)
    } else {
        // 'in June and July'
        if (months.length) {
            const monthNames = months.map((month) => (isMonth(month) ? formatMonth(Number(month), locale) : month))
            const monthsText = t('in {list}', { list: formatList(monthNames, locale) })
            words.push(monthsText)
        }
        // 'on day 3', 'on the last day of the month'
        if (monthDays.length) {
            words.push(formatByMonthDays(monthDays, event.freq, t, locale))
        }
    }
    // 'on Monday–Friday', 'on the last Friday'
    if (items('byday').length) {
        words.push(formatByDays(items('byday'), t, locale))
    }
    // hours/minutes/seconds as clock times, 'at 09:00 and 17:30' (null if not possible)
    const times = getRuleTimes(event)
    if (times) {
        const timesText = t('at {times}', { times: formatList(times.map(formatTime), locale) })
        words.push(timesText)
    }
    // the other lists one by one; hours/minutes/seconds only if not shown as times above
    Object.entries(BY_LIST_TEXTS).forEach(([field, format]) => {
        if (items(field).length && !(times && TIME_SET_EVENT_TIME_BY_LISTS.includes(field))) {
            words.push(format(formatList(items(field), locale), items(field).length, t))
        }
    })
    // which occurrences are kept, 'only the last one'
    if (items('bysetpos').length) {
        words.push(formatBySetPos(items('bysetpos'), t, locale))
    }
    // 'Every 2 weeks' + first phrase with a space, the rest after commas
    const freqText = getFreqText(event.freq, event.interval, t)
    const parts = [words.length ? `${freqText} ${words[0]}` : freqText, ...words.slice(1)]
    // when it stops: until wins over count
    if (withEnd && isSet(event.until)) {
        parts.push(formatUntil(event.until, t))
    } else if (withEnd && isSet(event.count)) {
        const countText = t('{count} times', { count: event.count })
        parts.push(countText)
    }
    return parts.join(', ')
}

// 08:00:00 → 08:00, seconds only when they matter
function formatTime (time) {
    return time?.endsWith(':00') ? time.slice(0, -3) : time
}

/**
 * The whole event in one sentence, for the summary under the form: the rule,
 * the time window of one occurrence, when it starts and when it stops
 */
export function formatTimeSetEventSummary (event, t, locale = 'en') {
    const start = splitDateTime(event.start)
    const startSeconds = toSeconds(start.date, start.time)
    if (startSeconds === null) {
        return ''
    }
    const endSeconds = getEndSeconds(event, startSeconds)
    const end = endSeconds === null ? null : fromSeconds(endSeconds)
    const isSameDay = end?.date === start.date
    const isAllDay = !!end && start.time === TIME_SET_EVENT_DAY_START && end.time === TIME_SET_EVENT_DAY_END
    const startTime = formatTime(start.time)
    if (!isSet(event.freq)) {
        if (!end) {
            return t('Once on {date} at {time}', { date: start.date, time: startTime })
        }
        if (isAllDay && isSameDay) {
            return t('Once on {date}, all day', { date: start.date })
        }
        if (isAllDay) {
            return t('Once from {start} to {end}, all day', { start: start.date, end: end.date })
        }
        if (isSameDay) {
            return t('Once on {date}, {window}', { date: start.date, window: `${startTime}–${formatTime(end.time)}` })
        }
        return t('Once from {start} to {end}', {
            start: `${start.date} ${startTime}`,
            end: `${end.date} ${formatTime(end.time)}`
        })
    }
    const parts = [formatTimeSetEventRule(event, t, locale, { withEnd: false })]
    if (hasTimeSetEventRuleTimes(event)) {
        // the rule sets the times, so the window only gives the length; one
        // second short of whole days (to 23:59:59) reads as whole days
        if (end) {
            const length = endSeconds - startSeconds
            const isWholeDays = (length + 1) % 86400 === 0
            const lengthText = t('for {duration} each', { duration: formatSeconds(isWholeDays ? length + 1 : length, t) })
            parts.push(lengthText)
        }
    } else if (!end) {
        const atText = t('at {start}', { start: startTime })
        parts.push(atText)
    } else if (isAllDay && isSameDay) {
        const allDayText = t('all day')
        parts.push(allDayText)
    } else if (isAllDay) {
        // to 23:59:59 of the last day: whole days
        const allDaysText = t('all day for {duration}', { duration: formatSeconds(endSeconds - startSeconds + 1, t) })
        parts.push(allDaysText)
    } else if (isSameDay) {
        parts.push(`${startTime}–${formatTime(end.time)}`)
    } else {
        // an occurrence that goes past midnight reads best by its length
        const windowText = t('{start} for {duration}', { start: startTime, duration: formatSeconds(endSeconds - startSeconds, t) })
        parts.push(windowText)
    }
    const startText = t('starting {date}', { date: start.date })
    parts.push(startText)
    if (isSet(event.until)) {
        parts.push(formatUntil(event.until, t))
    } else if (isSet(event.count)) {
        const countText = t('{count} times', { count: event.count })
        parts.push(countText)
    }
    return parts.join(', ')
}
