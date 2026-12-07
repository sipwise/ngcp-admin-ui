// The recurrence engine of time set events: which by lists a rule may not
// combine, what bysetpos keeps, where the first occurrence falls, and
// whether occurrences overlap. Pure functions of an event (API fields) or
// of the form data.

import {
    TIME_SET_EVENT_BY_FIELDS,
    TIME_SET_EVENT_DAY_END,
    TIME_SET_EVENT_DAY_START,
    TIME_SET_EVENT_TIME_BY_LISTS,
    TIME_SET_EVENT_WEEKDAYS,
    fromSeconds,
    getEndSeconds,
    isSet,
    isValidTimeSetEventDate,
    isValidTimeSetEventTime,
    splitDateTime,
    splitList,
    toSeconds,
    toTimeSetEventFormData,
    toTimeSetEventPayload
} from 'src/helpers/time-set-events'

/**
 * RFC 5545 limits which by lists a frequency takes. The new API rejects the same
 * combinations with a 422, but events stored before can still break them.
 * The reason a set list does not fit the rule, or null:
 * - yearlyOnly: weeks of the year only with yearly
 * - notDailyWeeklyMonthly: days of the year not with daily, weekly, monthly
 * - notWeekly: days of the month not with weekly
 * - positionMonthlyYearly: a weekday with a number only with monthly, or with
 *   yearly without weeks of the year
 * - needsOtherList: occurrences in each period pick from another by list
 * - setPosNever: they name none of the occurrences each period has (only the
 *   form checks this one, the API accepts it)
 */
export function getTimeSetEventByListConflict (formData, field) {
    const items = (name) => [].concat(formData?.[name] ?? []).filter(isSet)
    const freq = formData?.freq
    if (!freq || !items(field).length) {
        return null
    }
    switch (field) {
        case 'byweekno':
            return freq === 'yearly' ? null : 'yearlyOnly'
        case 'byyearday':
            return ['daily', 'weekly', 'monthly'].includes(freq) ? 'notDailyWeeklyMonthly' : null
        case 'bymonthday':
            return freq === 'weekly' ? 'notWeekly' : null
        case 'byday': {
            const hasPosition = items('byday').some((item) => !TIME_SET_EVENT_WEEKDAYS.includes(item))
            const allowsPosition = freq === 'monthly' || (freq === 'yearly' && !items('byweekno').length)
            return hasPosition && !allowsPosition ? 'positionMonthlyYearly' : null
        }
        case 'bysetpos':
            if (!TIME_SET_EVENT_BY_FIELDS.some((name) => name !== 'bysetpos' && items(name).length)) {
                return 'needsOtherList'
            }
            return getTimeSetEventSetPosEffect(formData)?.effect === 'never' ? 'setPosNever' : null
        default:
            return null
    }
}

/**
 * Whether the rule's hours, minutes or seconds set when the occurrences start
 */
export function hasTimeSetEventRuleTimes (event) {
    return isSet(event?.freq) && TIME_SET_EVENT_TIME_BY_LISTS.some((field) => splitList(event[field]).length)
}

const FREQ_MIN_GAP_SECONDS = {
    secondly: 1,
    minutely: 60,
    hourly: 3600,
    daily: 86400,
    weekly: 7 * 86400,
    monthly: 28 * 86400,
    yearly: 365 * 86400
}

/**
 * Whether one occurrence lasts longer than the time to the next one, so they
 * overlap. Only the frequency and interval count: a weekly rule on several
 * days can overlap with a shorter occurrence and is not caught.
 */
export function isTimeSetEventOverlapping (event) {
    const gap = FREQ_MIN_GAP_SECONDS[event?.freq]
    const start = splitDateTime(event?.start)
    const startSeconds = toSeconds(start.date, start.time)
    if (!gap || startSeconds === null) {
        return false
    }
    const endSeconds = getEndSeconds(event, startSeconds)
    const interval = Number(event.interval) > 1 ? Number(event.interval) : 1
    return endSeconds !== null && endSeconds - startSeconds > gap * interval
}

/**
 * Whether an occurrence of whole days fits between two occurrences: not with
 * a rule that repeats every day or more often, which a day would overlap
 */
export function canTimeSetEventLastDays (event) {
    const gap = FREQ_MIN_GAP_SECONDS[event?.freq]
    const interval = Number(event?.interval) > 1 ? Number(event.interval) : 1
    return !gap || gap * interval > 86400
}

/**
 * An end date days after the start on a rule that never stops reads like the
 * last day of the series: e.g. every day from 2026-12-03 to 2026-12-31 saved as
 * one occurrence of 29 days, every day. The patch that keeps the times of one
 * occurrence and stops the series on that end date instead; null when the form
 * does not look like that.
 */
export function getTimeSetEventRepeatUntilPatch (formData) {
    if (!formData.freq || formData.endMode !== 'end' || !formData.multiDay || formData.stopMode !== 'never' ||
        !isValidTimeSetEventDate(formData.endDate) || formData.endDate <= formData.startDate ||
        !isTimeSetEventOverlapping(toTimeSetEventPayload(formData))) {
        return null
    }
    // an end time not after the start time is on the next day, like 22:00 to 06:00
    const isOvernight = formData.endTime <= formData.startTime
    const endDate = isOvernight
        ? fromSeconds(toSeconds(formData.startDate, TIME_SET_EVENT_DAY_START) + 86400).date
        : formData.startDate
    return {
        multiDay: isOvernight,
        endDate,
        stopMode: 'until',
        untilDate: formData.endDate
    }
}

// The occurrences in each period of the rule when every period has the same
// number: the times of a day, of an hour or of a minute, the weekdays and
// times of a week. null when it depends on the period, as with months.
function getOccurrencesPerPeriod (event) {
    const count = (field) => splitList(event[field]).length || 1
    const days = splitList(event.byday)
    const hasDayFilters = ['bymonth', 'bymonthday', 'byyearday', 'byweekno'].some((field) => splitList(event[field]).length)
    switch (event.freq) {
        case 'secondly':
            return 1
        case 'minutely':
            return count('bysecond')
        case 'hourly':
            return count('byminute') * count('bysecond')
        case 'daily':
            return count('byhour') * count('byminute') * count('bysecond')
        case 'weekly':
            if (hasDayFilters || days.some((item) => !TIME_SET_EVENT_WEEKDAYS.includes(item))) {
                return null
            }
            return (days.length || 1) * count('byhour') * count('byminute') * count('bysecond')
        default:
            return null
    }
}

// the 1-based positions bysetpos keeps among total occurrences
function resolveSetPos (items, total) {
    const positions = items.map(Number).map((item) => (item > 0 ? item : total + 1 + item))
    return [...new Set(positions.filter((item) => item >= 1 && item <= total))]
}

/**
 * What "occurrences in each period" does when every period has the same
 * occurrences: 'never' when it names none of them, 'all' when it keeps all of
 * them; null when it picks some, or when the periods differ.
 */
export function getTimeSetEventSetPosEffect (event) {
    const items = splitList(event?.bysetpos)
    const total = isSet(event?.freq) && items.length ? getOccurrencesPerPeriod(event) : null
    if (!total) {
        return null
    }
    const kept = resolveSetPos(items, total)
    if (!kept.length) {
        return { effect: 'never', total }
    }
    return kept.length === total ? { effect: 'all', total } : null
}

const BYDAY_ITEM_PATTERN = /^([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)$/
const DAY_MS = 86400000
const MAX_RULE_INSTANCE_TIMES = 1440
export const TIME_SET_EVENT_START_SEARCH_YEARS = 10

function getDayFacts (date) {
    const [year, month, day] = date.split('-').map(Number)
    const time = Date.UTC(year, month - 1, day)
    return {
        date,
        time,
        year,
        month,
        day,
        daysInMonth: new Date(Date.UTC(year, month, 0)).getUTCDate(),
        daysInYear: (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY_MS,
        yearDay: (time - Date.UTC(year, 0, 1)) / DAY_MS + 1,
        weekdayIndex: (new Date(time).getUTCDay() + 6) % 7
    }
}

function toDateText (time) {
    return new Date(time).toISOString().slice(0, 10)
}

// a value of a by list, counted from the end when negative
function matchesNumber (items, value, total) {
    return items.some((item) => (item > 0 ? item === value : total + 1 + item === value))
}

// the nth weekday of a month or year: index is the day in it
function matchesNth (n, index, total) {
    return n > 0 ? Math.ceil(index / 7) === n : Math.ceil((total - index + 1) / 7) === -n
}

const DAILY_OR_LONGER_FREQS = ['daily', 'weekly', 'monthly', 'yearly']
const SHORTER_THAN_DAILY_FREQS = ['secondly', 'minutely', 'hourly']

// The rule in numbers: null with weeks of the year, a weekday with a number
// where it does not pick one, or too many times of day. Rules shorter than
// daily are only followed day by day (dayOnly): which days have occurrences.
function parseRule (event) {
    const start = splitDateTime(event.start)
    const freq = event.freq
    const days = splitList(event.byday).map((item) => BYDAY_ITEM_PATTERN.exec(item))
    const numbers = (field) => splitList(event[field]).map(Number)
    if (![...SHORTER_THAN_DAILY_FREQS, ...DAILY_OR_LONGER_FREQS].includes(freq) || !isValidTimeSetEventDate(start.date) ||
        !isValidTimeSetEventTime(start.time) || splitList(event.byweekno).length || days.some((item) => !item)) {
        return null
    }
    const byDays = days.map(([, n, weekday]) => ({ n: n ? Number(n) : 0, weekdayIndex: TIME_SET_EVENT_WEEKDAYS.indexOf(weekday) }))
    if (byDays.some((item) => item.n) && !['monthly', 'yearly'].includes(freq)) {
        return null
    }
    const until = splitDateTime(event.until)
    const rule = {
        freq,
        interval: Math.max(Number(event.interval) || 1, 1),
        dayOnly: SHORTER_THAN_DAILY_FREQS.includes(freq),
        start: `${start.date} ${start.time}`,
        startFacts: getDayFacts(start.date),
        until: isSet(event.until) ? `${until.date} ${until.time ?? TIME_SET_EVENT_DAY_END}` : null,
        months: numbers('bymonth'),
        monthDays: numbers('bymonthday'),
        yearDays: numbers('byyearday'),
        byDays,
        setPos: splitList(event.bysetpos),
        wkstIndex: Math.max(TIME_SET_EVENT_WEEKDAYS.indexOf(event.wkst ?? 'MO'), 0),
        times: []
    }
    if (rule.dayOnly) {
        return rule
    }
    const startParts = start.time.split(':')
    const timeLists = TIME_SET_EVENT_TIME_BY_LISTS.map((field, index) => {
        const items = splitList(event[field]).map(Number).sort((a, b) => a - b)
        return items.length ? items : [Number(startParts[index])]
    })
    const times = timeLists[0].flatMap((hour) => timeLists[1].flatMap((minute) => timeLists[2].map((second) =>
        [hour, minute, second].map((item) => String(item).padStart(2, '0')).join(':'))))
    if (times.length > MAX_RULE_INSTANCE_TIMES) {
        return null
    }
    return { ...rule, times }
}

function matchesDay (facts, rule) {
    const { freq, months, monthDays, yearDays, byDays, startFacts } = rule
    const inMonth = freq === 'monthly' || (freq === 'yearly' && months.length > 0)
    const matchesByDay = ({ n, weekdayIndex }) => weekdayIndex === facts.weekdayIndex && (!n || (inMonth
        ? matchesNth(n, facts.day, facts.daysInMonth)
        : matchesNth(n, facts.yearDay, facts.daysInYear)))
    if ((months.length && !months.includes(facts.month)) ||
        (monthDays.length && !matchesNumber(monthDays, facts.day, facts.daysInMonth)) ||
        (yearDays.length && !matchesNumber(yearDays, facts.yearDay, facts.daysInYear)) ||
        (byDays.length && !byDays.some(matchesByDay))) {
        return false
    }
    // what the rule leaves out comes from the start
    if (monthDays.length || yearDays.length || byDays.length) {
        return true
    }
    switch (freq) {
        case 'weekly':
            return facts.weekdayIndex === startFacts.weekdayIndex
        case 'monthly':
            return facts.day === startFacts.day
        case 'yearly':
            return facts.day === startFacts.day && (months.length > 0 || facts.month === startFacts.month)
        default:
            return true
    }
}

// the first day of the period that holds the day, and of the one after it
function getPeriod (facts, rule) {
    switch (rule.freq) {
        case 'weekly': {
            const first = facts.time - ((facts.weekdayIndex - rule.wkstIndex + 7) % 7) * DAY_MS
            return { first, next: first + 7 * DAY_MS }
        }
        case 'monthly':
            return { first: Date.UTC(facts.year, facts.month - 1, 1), next: Date.UTC(facts.year, facts.month, 1) }
        case 'yearly':
            return { first: Date.UTC(facts.year, 0, 1), next: Date.UTC(facts.year + 1, 0, 1) }
        default:
            return { first: facts.time, next: facts.time + DAY_MS }
    }
}

// the period interval periods after this one: an interval counts from the
// period of the start
function getNextPeriod (period, rule) {
    const facts = getDayFacts(toDateText(period.first))
    switch (rule.freq) {
        case 'weekly':
            return getPeriod(getDayFacts(toDateText(period.first + 7 * rule.interval * DAY_MS)), rule)
        case 'monthly':
            return getPeriod(getDayFacts(toDateText(Date.UTC(facts.year, facts.month - 1 + rule.interval, 1))), rule)
        case 'yearly':
            return getPeriod(getDayFacts(toDateText(Date.UTC(facts.year + rule.interval, 0, 1))), rule)
        default:
            return getPeriod(getDayFacts(toDateText(period.first + rule.interval * DAY_MS)), rule)
    }
}

// The first day at or after time in a month the rule names, so a search jumps
// over the other months instead of walking them day by day: a rule on 30
// February looks at 28 days a year, not 365. Infinity when it names no month
// that exists.
function skipToRuleMonth (time, rule) {
    if (!rule.months.length) {
        return time
    }
    const date = new Date(time)
    for (let step = 0; step < 12; step++) {
        const monthStart = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + step, 1)
        if (rule.months.includes(new Date(monthStart).getUTCMonth() + 1)) {
            return step ? monthStart : time
        }
    }
    return Infinity
}

// the first period of the rule, after this one, that ends after time
function getPeriodEndingAfter (period, time, rule) {
    const from = new Date(period.first)
    const to = new Date(time)
    switch (rule.freq) {
        case 'monthly': {
            const months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth()
            const steps = Math.max(Math.ceil(months / rule.interval), 1)
            const first = Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + steps * rule.interval, 1)
            return getPeriod(getDayFacts(toDateText(first)), rule)
        }
        case 'yearly': {
            const steps = Math.max(Math.ceil((to.getUTCFullYear() - from.getUTCFullYear()) / rule.interval), 1)
            return getPeriod(getDayFacts(`${from.getUTCFullYear() + steps * rule.interval}-01-01`), rule)
        }
        default: {
            // days and weeks: periods of the same length, interval periods apart
            const step = (period.next - period.first) * rule.interval
            const steps = Math.max(Math.floor((time - period.next) / step) + 1, 1)
            return getPeriod(getDayFacts(toDateText(period.first + steps * step)), rule)
        }
    }
}

// the occurrences of one period, in order, after bysetpos
function getPeriodInstances (period, rule) {
    const instances = []
    for (let time = skipToRuleMonth(period.first, rule); time < period.next; time = skipToRuleMonth(time + DAY_MS, rule)) {
        const facts = getDayFacts(toDateText(time))
        if (matchesDay(facts, rule)) {
            rule.times.forEach((item) => instances.push(`${facts.date} ${item}`))
        }
    }
    if (!rule.setPos.length) {
        return instances
    }
    const kept = resolveSetPos(rule.setPos, instances.length)
    return instances.filter((item, index) => kept.includes(index + 1))
}

/**
 * The platform (Kamailio's tmrec_match_ical, through libical) applies an
 * event from the first occurrence the rule gives at or after the start: a
 * start that does not fit the rule is skipped, unlike in RFC 5545 where it
 * counts as the first occurrence. The API documents the same since MT#66929
 * (the first occurrence is the first match after the start).
 *
 * null when the start fits, or when this check cannot tell; otherwise the
 * first occurrence within the next years ('later'), or why there is none: the
 * rule ends first ('ended') or nothing fits ('none'). Rules shorter than daily
 * only get 'ended' and 'none', from the days alone (their interval is not
 * followed). The search stops at the last day of the series: nothing after it
 * applies.
 */
export function getTimeSetEventStartCheck (event) {
    const rule = isSet(event?.freq) ? parseRule(event) : null
    if (!rule) {
        return null
    }
    const lastTime = Date.UTC(rule.startFacts.year + TIME_SET_EVENT_START_SEARCH_YEARS, 0, 1)
    const untilDate = rule.until?.slice(0, 10)
    const untilEnd = isValidTimeSetEventDate(untilDate) ? getDayFacts(untilDate).time + DAY_MS : Infinity
    const search = {
        end: Math.min(lastTime, untilEnd),
        notFound: { result: untilEnd <= lastTime ? 'ended' : 'none' }
    }
    if (rule.dayOnly) {
        return getFirstDayCheck(rule, search)
    }
    let period = getPeriod(rule.startFacts, rule)
    while (period.first < search.end) {
        const monthDay = skipToRuleMonth(period.first, rule)
        if (monthDay === Infinity) {
            break
        }
        if (monthDay >= period.next) {
            period = getPeriodEndingAfter(period, monthDay, rule)
            continue
        }
        const first = getPeriodInstances(period, rule).find((item) => item >= rule.start)
        // until first: a start that fits the rule still never applies after it
        if (first && rule.until && first > rule.until) {
            return { result: 'ended' }
        }
        if (first) {
            return first === rule.start ? null : { result: 'later', start: first }
        }
        period = getNextPeriod(period, rule)
    }
    return search.notFound
}

function getFirstDayCheck (rule, search) {
    for (let time = skipToRuleMonth(rule.startFacts.time, rule); time < search.end; time = skipToRuleMonth(time + DAY_MS, rule)) {
        const facts = getDayFacts(toDateText(time))
        if (matchesDay(facts, rule)) {
            // on the start day, the first moment that can fit is the start itself
            const dayStart = `${facts.date} ${TIME_SET_EVENT_DAY_START}`
            const first = dayStart > rule.start ? dayStart : rule.start
            return rule.until && first > rule.until ? { result: 'ended' } : null
        }
    }
    return search.notFound
}

/**
 * Why a stored event may never apply, for the events list: its rule breaks one
 * of the RFC 5545 rules the form checks ('conflict'), or nothing fits the rule
 * before it ends ('ended') or in the years the start check looks ahead
 * ('none'). null when it applies, or when the checks cannot tell.
 */
export function getTimeSetEventRuleProblem (event) {
    const formData = toTimeSetEventFormData(event)
    if (TIME_SET_EVENT_BY_FIELDS.some((field) => getTimeSetEventByListConflict(formData, field))) {
        return 'conflict'
    }
    const result = getTimeSetEventStartCheck(event)?.result
    return result === 'ended' || result === 'none' ? result : null
}
