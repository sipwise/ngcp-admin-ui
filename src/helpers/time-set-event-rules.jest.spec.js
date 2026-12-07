import {
    canTimeSetEventLastDays,
    getTimeSetEventByListConflict,
    getTimeSetEventRepeatUntilPatch,
    getTimeSetEventRuleProblem,
    getTimeSetEventSetPosEffect,
    getTimeSetEventStartCheck,
    isTimeSetEventOverlapping
} from 'src/helpers/time-set-event-rules'
import { toTimeSetEventFormData, toTimeSetEventPayload } from 'src/helpers/time-set-events'

describe('isTimeSetEventOverlapping', () => {
    it('tells when one occurrence lasts longer than the time to the next one', () => {
        const allDay = (days) => ({ start: '2026-12-03 00:00:00', end: `2026-12-${String(2 + days).padStart(2, '0')} 23:59:59` })
        expect(isTimeSetEventOverlapping({ ...allDay(15), freq: 'daily', count: 9 })).toBe(true)
        expect(isTimeSetEventOverlapping({ ...allDay(1), freq: 'daily' })).toBe(false)
        expect(isTimeSetEventOverlapping({ ...allDay(8), freq: 'weekly' })).toBe(true)
        // the interval makes room
        expect(isTimeSetEventOverlapping({ ...allDay(8), freq: 'weekly', interval: 2 })).toBe(false)
        expect(isTimeSetEventOverlapping({ start: '2026-12-03 08:00:00', duration: 'PT2H', freq: 'hourly' })).toBe(true)
        // ending when the next one starts is no overlap
        expect(isTimeSetEventOverlapping({ start: '2026-12-03 08:00:00', duration: 'PT1H', freq: 'hourly' })).toBe(false)
        expect(isTimeSetEventOverlapping({ start: '2026-12-03 08:00:00', duration: 'P29D', freq: 'monthly' })).toBe(true)
    })

    it('never warns about a single event or one without an end', () => {
        expect(isTimeSetEventOverlapping({ start: '2026-12-03 00:00:00', end: '2026-12-31 23:59:59' })).toBe(false)
        expect(isTimeSetEventOverlapping({ start: '2026-12-03 08:00:00', freq: 'secondly' })).toBe(false)
    })
})

describe('getTimeSetEventRepeatUntilPatch', () => {
    const formData = (event) => toTimeSetEventFormData({ start: '2026-12-03 00:00:00', end: '2026-12-31 23:59:59', ...event })

    it('turns an end date days later on a never ending rule into the last day of the series', () => {
        const data = formData({ freq: 'daily' })
        const patch = getTimeSetEventRepeatUntilPatch(data)
        expect(patch).toEqual({ multiDay: false, endDate: '2026-12-03', stopMode: 'until', untilDate: '2026-12-31' })
        const payload = toTimeSetEventPayload({ ...data, ...patch })
        expect(payload).toMatchObject({ start: '2026-12-03 00:00:00', end: '2026-12-03 23:59:59', until: '2026-12-31 23:59:59' })
        expect(isTimeSetEventOverlapping(payload)).toBe(false)
    })

    it('keeps an occurrence that ends after midnight on the next day', () => {
        const patch = getTimeSetEventRepeatUntilPatch(formData({ start: '2026-12-03 22:00:00', end: '2026-12-31 06:00:00', freq: 'daily' }))
        expect(patch).toEqual({ multiDay: true, endDate: '2026-12-04', stopMode: 'until', untilDate: '2026-12-31' })
    })

    it('leaves rules that do not look like that alone', () => {
        // no overlap: a long occurrence once a month
        expect(getTimeSetEventRepeatUntilPatch(formData({ end: '2026-12-05 23:59:59', freq: 'monthly' }))).toBeNull()
        // the series already stops
        expect(getTimeSetEventRepeatUntilPatch(formData({ freq: 'daily', count: 9 }))).toBeNull()
        expect(getTimeSetEventRepeatUntilPatch(formData({ freq: 'daily', until: '2027-01-31 23:59:59' }))).toBeNull()
        // a duration, or no repeat
        expect(getTimeSetEventRepeatUntilPatch(formData({ end: null, duration: 'P28D', freq: 'daily' }))).toBeNull()
        expect(getTimeSetEventRepeatUntilPatch(formData({}))).toBeNull()
    })
})

describe('canTimeSetEventLastDays', () => {
    it('allows days only when they fit between two occurrences', () => {
        expect(canTimeSetEventLastDays({})).toBe(true)
        expect(canTimeSetEventLastDays({ freq: 'weekly' })).toBe(true)
        expect(canTimeSetEventLastDays({ freq: 'daily' })).toBe(false)
        expect(canTimeSetEventLastDays({ freq: 'daily', interval: 2 })).toBe(true)
        expect(canTimeSetEventLastDays({ freq: 'hourly', interval: 24 })).toBe(false)
        expect(canTimeSetEventLastDays({ freq: 'hourly', interval: 30 })).toBe(true)
        expect(canTimeSetEventLastDays({ freq: 'minutely' })).toBe(false)
    })
})

describe('getTimeSetEventByListConflict', () => {
    const conflict = (formData, field) => getTimeSetEventByListConflict(formData, field)

    it('tells which by lists the frequency does not take', () => {
        expect(conflict({ freq: 'monthly', byweekno: ['1'] }, 'byweekno')).toBe('yearlyOnly')
        expect(conflict({ freq: 'yearly', byweekno: ['1'] }, 'byweekno')).toBeNull()
        expect(conflict({ freq: 'daily', byyearday: ['99'] }, 'byyearday')).toBe('notDailyWeeklyMonthly')
        expect(conflict({ freq: 'hourly', byyearday: ['99'] }, 'byyearday')).toBeNull()
        expect(conflict({ freq: 'weekly', bymonthday: ['-1'] }, 'bymonthday')).toBe('notWeekly')
        expect(conflict({ freq: 'daily', bymonthday: ['-1'] }, 'bymonthday')).toBeNull()
    })

    it('takes a weekday with a number only where it picks one of them', () => {
        expect(conflict({ freq: 'weekly', byday: ['MO', '1FR'] }, 'byday')).toBe('positionMonthlyYearly')
        expect(conflict({ freq: 'yearly', byday: ['20MO'], byweekno: ['1'] }, 'byday')).toBe('positionMonthlyYearly')
        expect(conflict({ freq: 'yearly', byday: ['20MO'] }, 'byday')).toBeNull()
        expect(conflict({ freq: 'monthly', byday: ['-1FR'] }, 'byday')).toBeNull()
        expect(conflict({ freq: 'weekly', byday: ['MO', 'FR'] }, 'byday')).toBeNull()
    })

    it('needs another by list for the occurrences in each period', () => {
        expect(conflict({ freq: 'monthly', bysetpos: ['-1'], byday: [] }, 'bysetpos')).toBe('needsOtherList')
        expect(conflict({ freq: 'monthly', bysetpos: ['-1'], byday: ['MO'] }, 'bysetpos')).toBeNull()
        expect(conflict({ freq: 'daily', bysetpos: ['366'], bymonth: ['6'] }, 'bysetpos')).toBe('setPosNever')
    })

    it('says nothing about an empty list or a single event', () => {
        expect(conflict({ freq: 'daily', byyearday: [] }, 'byyearday')).toBeNull()
        expect(conflict({ freq: null, byyearday: ['99'] }, 'byyearday')).toBeNull()
    })
})

describe('getTimeSetEventSetPosEffect', () => {
    it('tells when the occurrences in each period keep all of them or none', () => {
        const daily = { freq: 'daily', byhour: '9,23', byminute: '44' }
        expect(getTimeSetEventSetPosEffect({ ...daily, bysetpos: '1,-1' })).toEqual({ effect: 'all', total: 2 })
        expect(getTimeSetEventSetPosEffect({ ...daily, bysetpos: '1' })).toBeNull()
        expect(getTimeSetEventSetPosEffect({ ...daily, bysetpos: '3,-3' })).toEqual({ effect: 'never', total: 2 })
        expect(getTimeSetEventSetPosEffect({ freq: 'daily', bysetpos: '366' })).toEqual({ effect: 'never', total: 1 })
        expect(getTimeSetEventSetPosEffect({ freq: 'weekly', byday: 'MO,FR', bysetpos: '2' })).toBeNull()
        expect(getTimeSetEventSetPosEffect({ freq: 'weekly', byday: 'MO,FR', bysetpos: '-1,1' })).toEqual({ effect: 'all', total: 2 })
    })

    it('cannot tell when the periods differ', () => {
        expect(getTimeSetEventSetPosEffect({ freq: 'monthly', byday: 'MO,TU,WE,TH,FR', bysetpos: '-1' })).toBeNull()
        expect(getTimeSetEventSetPosEffect({ freq: 'weekly', byday: 'MO', bymonth: '6', bysetpos: '9' })).toBeNull()
        expect(getTimeSetEventSetPosEffect({ freq: 'daily' })).toBeNull()
    })
})

describe('getTimeSetEventStartCheck', () => {
    it('says nothing when the start is the first occurrence of the rule', () => {
        const fits = [
            { start: '2026-12-03 00:00:00', freq: 'daily' },
            { start: '2026-12-03 08:00:00', freq: 'weekly', byday: 'TH' },
            { start: '2026-12-31 00:00:00', freq: 'monthly', bymonthday: '-1' },
            { start: '2026-12-25 00:00:00', freq: 'yearly', bymonth: '12', bymonthday: '25' },
            { start: '2026-12-03 00:00:00', freq: 'monthly', byday: '1TH' },
            { start: '2026-12-31 00:00:00', freq: 'monthly', byday: 'MO,TU,WE,TH,FR', bysetpos: '-1' },
            { start: '2026-12-03 09:44:00', freq: 'daily', byhour: '9,23', byminute: '44' }
        ]
        fits.forEach((event) => {
            expect(getTimeSetEventStartCheck(event)).toBeNull()
        })
    })

    it('finds the first start that fits the rule', () => {
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 08:00:00', freq: 'weekly', byday: 'MO,WE,FR' }))
            .toEqual({ result: 'later', start: '2026-12-04 08:00:00' })
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'daily', byhour: '9,23', byminute: '44' }))
            .toEqual({ result: 'later', start: '2026-12-03 09:44:00' })
        // 2026-12-31 is a Thursday, the last working day of the month
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'monthly', byday: 'MO,TU,WE,TH,FR', bysetpos: '-1' }))
            .toEqual({ result: 'later', start: '2026-12-31 00:00:00' })
        // what the rule leaves out comes from the start: June 3
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'yearly', bymonth: '6' }))
            .toEqual({ result: 'later', start: '2027-06-03 00:00:00' })
        const event = {
            start: '2026-12-03 00:00:00',
            freq: 'daily',
            bymonth: '6',
            bymonthday: '9,11,3',
            byday: 'MO',
            byhour: '9,23',
            byminute: '44',
            bysetpos: '1,-1'
        }
        expect(getTimeSetEventStartCheck(event)).toEqual({ result: 'later', start: '2029-06-11 09:44:00' })
    })

    it('only looks at the periods the interval keeps', () => {
        // every other week from the week of Thursday 2026-12-03: the Monday
        // after it is in a skipped week
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 08:00:00', freq: 'weekly', interval: 2, byday: 'MO' }))
            .toEqual({ result: 'later', start: '2026-12-14 08:00:00' })
        // every 4 months from December keeps December, April and August only
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'monthly', interval: 4, bymonth: '6' }))
            .toEqual({ result: 'none' })
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'monthly', interval: 3, bymonth: '6' }))
            .toEqual({ result: 'later', start: '2027-06-03 00:00:00' })
        // every third day from Thursday 2026-12-03: Saturday 12-05 is skipped
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'daily', interval: 3, byday: 'SA' }))
            .toEqual({ result: 'later', start: '2026-12-12 00:00:00' })
        // every other year from 2026: 2027 is skipped
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'yearly', interval: 2, bymonth: '6' }))
            .toEqual({ result: 'later', start: '2028-06-03 00:00:00' })
    })

    it('tells when nothing fits, or not before the rule ends', () => {
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'daily', bymonth: '2', bymonthday: '30' }))
            .toEqual({ result: 'none' })
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'weekly', byday: 'MO', until: '2026-12-06 23:59:59' }))
            .toEqual({ result: 'ended' })
    })

    it('tells a start that fits the rule but comes after it ends', () => {
        // Thursday 2026-12-31 fits weekly on Thursday, but the last day is in November
        expect(getTimeSetEventStartCheck({ start: '2026-12-31 00:00:00', freq: 'weekly', byday: 'TH', until: '2026-11-04 23:59:59' }))
            .toEqual({ result: 'ended' })
        expect(getTimeSetEventStartCheck({ start: '2026-12-31 00:00:00', freq: 'weekly', byday: 'TH', until: '2026-12-31 23:59:59' }))
            .toBeNull()
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 10:00:00', freq: 'hourly', until: '2026-12-03 09:00:00' }))
            .toEqual({ result: 'ended' })
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 10:00:00', freq: 'hourly', until: '2026-12-03 10:00:00' }))
            .toBeNull()
    })

    it('jumps over the months the rule leaves out on the periods the interval keeps', () => {
        const check = (event) => getTimeSetEventStartCheck({ start: '2027-01-15 08:00:00', ...event })
        // every 2 months from January reaches March; from February it never does
        expect(check({ freq: 'monthly', interval: 2, bymonth: '3', bymonthday: '15' }))
            .toEqual({ result: 'later', start: '2027-03-15 08:00:00' })
        expect(check({ start: '2027-02-15 08:00:00', freq: 'monthly', interval: 2, bymonth: '3', bymonthday: '15' }))
            .toEqual({ result: 'none' })
        // every 3 days from 1 January: 3 February is the first day of February it keeps
        expect(check({ start: '2027-01-01 08:00:00', freq: 'daily', interval: 3, bymonth: '2' }))
            .toEqual({ result: 'later', start: '2027-02-03 08:00:00' })
        // every 2 weeks from Monday 22 February skips the week of 1 March
        expect(check({ start: '2027-02-22 08:00:00', freq: 'weekly', interval: 2, byday: 'MO', bymonth: '3' }))
            .toEqual({ result: 'later', start: '2027-03-08 08:00:00' })
        expect(check({ freq: 'yearly', bymonth: '4', bymonthday: '31' })).toEqual({ result: 'none' })
    })

    it('stops looking at the last day of the series', () => {
        expect(getTimeSetEventStartCheck({ start: '2026-12-07 08:00:00', freq: 'daily', bymonth: '2', bymonthday: '30', until: '2027-12-31 23:59:59' }))
            .toEqual({ result: 'ended' })
        expect(getTimeSetEventStartCheck({ start: '2026-12-07 08:00:00', freq: 'minutely', bymonth: '2', bymonthday: '30', until: '2027-12-31 23:59:59' }))
            .toEqual({ result: 'ended' })
        expect(getTimeSetEventStartCheck({ start: '2026-12-07 08:00:00', freq: 'daily', bymonth: '2', bymonthday: '28', until: '2027-02-28 08:00:00' }))
            .toEqual({ result: 'later', start: '2027-02-28 08:00:00' })
    })

    it('follows rules shorter than daily day by day', () => {
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'hourly', byminute: '30' })).toBeNull()
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'hourly', bymonth: '6' })).toBeNull()
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'minutely', bymonth: '2', bymonthday: '30' }))
            .toEqual({ result: 'none' })
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'hourly', byday: 'MO', until: '2026-12-06 23:59:59' }))
            .toEqual({ result: 'ended' })
    })

    it('cannot tell for rules it does not follow', () => {
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: 'yearly', byweekno: '20' })).toBeNull()
        expect(getTimeSetEventStartCheck({ start: '2026-12-03 00:00:00', freq: null })).toBeNull()
    })
})

describe('getTimeSetEventRuleProblem', () => {
    it('finds stored events that break RFC 5545', () => {
        expect(getTimeSetEventRuleProblem({ start: '2026-12-03 00:00:00', freq: 'weekly', bymonthday: '15' })).toBe('conflict')
        expect(getTimeSetEventRuleProblem({ start: '2026-12-03 00:00:00', freq: 'weekly', byday: '1MO,TU' })).toBe('conflict')
        expect(getTimeSetEventRuleProblem({ start: '2026-12-03 00:00:00', freq: 'monthly', bysetpos: '-1' })).toBe('conflict')
        expect(getTimeSetEventRuleProblem({ start: '2026-12-03 00:00:00', freq: 'monthly', byday: '1MO,-1FR' })).toBeNull()
        expect(getTimeSetEventRuleProblem({ start: '2026-12-03 00:00:00', freq: null })).toBeNull()
    })

    it('finds stored events that never apply', () => {
        // the last day is before the start
        expect(getTimeSetEventRuleProblem({ start: '2026-12-31 00:00:00', freq: 'weekly', byday: 'TH', until: '2026-11-04 23:59:59' }))
            .toBe('ended')
        expect(getTimeSetEventRuleProblem({ start: '2026-12-03 00:00:00', freq: 'daily', bymonth: '2', bymonthday: '30' }))
            .toBe('none')
        // a skipped start still applies, on a later day
        expect(getTimeSetEventRuleProblem({ start: '2026-12-03 00:00:00', freq: 'weekly', byday: 'MO' })).toBeNull()
    })
})
