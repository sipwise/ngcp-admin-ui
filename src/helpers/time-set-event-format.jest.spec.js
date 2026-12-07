import {
    formatTimeSetEventByDay,
    formatTimeSetEventDuration,
    formatTimeSetEventRule,
    formatTimeSetEventSummary
} from 'src/helpers/time-set-event-format'

// like vue-i18n: a number picks the singular or the plural form and is the {count}
function t (key, params = {}) {
    if (typeof params === 'number') {
        const forms = key.split(' | ')
        return t(params === 1 ? forms[0] : forms[forms.length - 1], { count: params })
    }
    return key.replace(/\{(\w+)\}/g, (match, name) => params[name])
}

describe('formatTimeSetEventDuration', () => {
    it('describes a duration in words', () => {
        expect(formatTimeSetEventDuration('P1DT2H30M', t)).toBe('1 day 2 hours 30 minutes')
        expect(formatTimeSetEventDuration('P2W', t)).toBe('14 days')
        expect(formatTimeSetEventDuration('PT1S', t)).toBe('1 second')
        // every unit within its range
        expect(formatTimeSetEventDuration('P4DT31H59M59S', t)).toBe('5 days 7 hours 59 minutes 59 seconds')
    })
})

describe('formatTimeSetEventRule', () => {
    it('describes a single event', () => {
        expect(formatTimeSetEventRule({ freq: null }, t)).toBe('Once')
    })

    it('describes the frequency, interval, by lists and stop', () => {
        expect(formatTimeSetEventRule({ freq: 'weekly', interval: 1, byday: 'FR,MO' }, t))
            .toBe('Every week on Monday and Friday')
        expect(formatTimeSetEventRule({ freq: 'weekly', interval: 2, byday: 'MO', count: 10 }, t))
            .toBe('Every 2 weeks on Monday, 10 times')
        expect(formatTimeSetEventRule({ freq: 'monthly', byday: '-1FR', until: '2027-01-01 00:00:00' }, t))
            .toBe('Every month on the last Friday, until 2027-01-01 00:00')
        expect(formatTimeSetEventRule({ freq: 'yearly', bymonth: '6,7', byhour: '9' }, t))
            .toBe('Every year in June and July, at hour 9')
    })

    it('reads weekdays in a row as a range', () => {
        expect(formatTimeSetEventRule({ freq: 'weekly', byday: 'MO,TU,WE,TH,FR' }, t)).toBe('Every week on Monday–Friday')
        expect(formatTimeSetEventRule({ freq: 'weekly', byday: 'MO,TU,TH' }, t)).toBe('Every week on Monday, Tuesday, and Thursday')
    })

    it('names the days of the month and of the year', () => {
        expect(formatTimeSetEventRule({ freq: 'monthly', bymonthday: '3' }, t)).toBe('Every month on day 3')
        expect(formatTimeSetEventRule({ freq: 'monthly', bymonthday: '1,15' }, t)).toBe('Every month on days 1 and 15')
        expect(formatTimeSetEventRule({ freq: 'monthly', bymonthday: '-1' }, t)).toBe('Every month on the last day')
        expect(formatTimeSetEventRule({ freq: 'yearly', bymonth: '12', bymonthday: '25' }, t)).toBe('Every year on December 25')
    })

    it('puts each further condition after a comma, naming what it counts in', () => {
        const event = { freq: 'daily', bymonth: '7,9', bymonthday: '-1', byday: 'SU', byyearday: '99', bysetpos: '366' }
        expect(formatTimeSetEventRule(event, t)).toBe('Every day in July and September, on the last day of the month, ' +
            'on Sunday, on day 99 of the year, only occurrence 366')
        expect(formatTimeSetEventRule({ freq: 'daily', bymonthday: '1,15' }, t)).toBe('Every day on days 1 and 15 of the month')
        expect(formatTimeSetEventRule({ freq: 'yearly', byweekno: '1,53', byhour: '8,12', byminute: '30' }, t))
            .toBe('Every year in weeks 1 and 53 of the year, at hours 8 and 12, at minute 30')
        expect(formatTimeSetEventRule({ freq: 'hourly', byyearday: '-1', bysecond: '0,30', bysetpos: '1,2' }, t))
            .toBe('Every hour on day -1 of the year, at seconds 0 and 30, only occurrences 1 and 2')
    })

    it('lists the numbers in order, those from the end last', () => {
        expect(formatTimeSetEventRule({ freq: 'monthly', bymonthday: '-1,15,1,-3' }, t)).toBe('Every month on days 1, 15, -3, and -1')
    })

    it('reads hours, minutes and seconds of a daily or longer rule as the times they give', () => {
        const event = { start: '2026-12-03 00:00:00', freq: 'daily', bymonth: '6', bymonthday: '9,11,3', byday: 'MO', byhour: '23,9', byminute: '44' }
        expect(formatTimeSetEventRule(event, t)).toBe('Every day in June, on days 3, 9, and 11 of the month, on Monday, at 09:44 and 23:44')
        // the start gives what the rule leaves out
        expect(formatTimeSetEventRule({ start: '2026-12-03 08:30:15', freq: 'weekly', byday: 'MO', byhour: '9' }, t))
            .toBe('Every week on Monday, at 09:30:15')
        // too many times, or a rule shorter than a day: the lists themselves
        expect(formatTimeSetEventRule({ start: '2026-12-03 00:00:00', freq: 'daily', byhour: '8,9,10,11', byminute: '0,30' }, t))
            .toBe('Every day at hours 8, 9, 10, and 11, at minutes 0 and 30')
        expect(formatTimeSetEventRule({ start: '2026-12-03 00:00:00', freq: 'hourly', byminute: '0,30' }, t))
            .toBe('Every hour at minutes 0 and 30')
    })

    it('describes which occurrences are kept', () => {
        expect(formatTimeSetEventRule({ freq: 'monthly', byday: 'MO,TU,WE,TH,FR', bysetpos: '-1' }, t))
            .toBe('Every month on Monday–Friday, only the last one')
    })

    it('leaves out the stop when asked to', () => {
        expect(formatTimeSetEventRule({ freq: 'daily', until: '2027-01-01 23:59:59' }, t)).toBe('Every day, until 2027-01-01')
        expect(formatTimeSetEventRule({ freq: 'daily', count: 3 }, t, 'en', { withEnd: false })).toBe('Every day')
    })

    it('names the weekdays with their position', () => {
        expect(formatTimeSetEventByDay('TH', t)).toBe('Thursday')
        expect(formatTimeSetEventByDay('+2TU', t)).toBe('second Tuesday')
        expect(formatTimeSetEventByDay('-2SU', t)).toBe('-2 Sunday')
        expect(formatTimeSetEventByDay('XX', t)).toBe('XX')
    })
})

describe('formatTimeSetEventSummary', () => {
    it('describes a single event by its dates and times', () => {
        const cases = [
            [{ start: '2026-12-03 00:00:00', end: '2026-12-03 23:59:59' }, 'Once on 2026-12-03, all day'],
            [{ start: '2026-12-24 00:00:00', end: '2026-12-26 23:59:59' }, 'Once from 2026-12-24 to 2026-12-26, all day'],
            [{ start: '2026-12-03 08:00:00', end: '2026-12-03 17:30:00' }, 'Once on 2026-12-03, 08:00–17:30'],
            [{ start: '2026-12-24 18:00:00', end: '2026-12-26 08:00:00' }, 'Once from 2026-12-24 18:00 to 2026-12-26 08:00'],
            [{ start: '2026-12-03 08:00:00', end: null }, 'Once on 2026-12-03 at 08:00'],
            // a duration reads as the end it leads to
            [{ start: '2026-12-03 08:00:15', duration: 'PT8H' }, 'Once on 2026-12-03, 08:00:15–16:00:15'],
            [{ start: '2026-12-03 00:00:00', duration: 'P4DT31H59M59S' }, 'Once from 2026-12-03 00:00 to 2026-12-08 07:59:59']
        ]
        cases.forEach(([event, expected]) => {
            expect(formatTimeSetEventSummary(event, t)).toBe(expected)
        })
    })

    it('describes a repeating event by its rule, its window and when it starts and stops', () => {
        const cases = [
            [
                { start: '2026-12-03 08:00:00', end: '2026-12-03 17:30:00', freq: 'weekly', byday: 'MO,TU,WE,TH,FR', until: '2027-06-30 23:59:59' },
                'Every week on Monday–Friday, 08:00–17:30, starting 2026-12-03, until 2027-06-30'
            ],
            [
                { start: '2026-12-25 00:00:00', end: '2026-12-25 23:59:59', freq: 'yearly', bymonth: '12', bymonthday: '25' },
                'Every year on December 25, all day, starting 2026-12-25'
            ],
            [
                { start: '2026-12-24 00:00:00', end: '2026-12-26 23:59:59', freq: 'yearly', bymonth: '12', bymonthday: '24' },
                'Every year on December 24, all day for 3 days, starting 2026-12-24'
            ],
            // past midnight: the length, not the first end date
            [
                { start: '2026-12-04 18:00:00', end: '2026-12-07 08:00:00', freq: 'weekly', byday: 'FR', count: 4 },
                'Every week on Friday, 18:00 for 2 days 14 hours, starting 2026-12-04, 4 times'
            ],
            [
                { start: '2026-12-03 08:00:00', duration: 'PT90M', freq: 'daily' },
                'Every day, 08:00–09:30, starting 2026-12-03'
            ],
            [
                { start: '2026-12-03 08:00:00', freq: 'hourly' },
                'Every hour, at 08:00, starting 2026-12-03'
            ]
        ]
        cases.forEach(([event, expected]) => {
            expect(formatTimeSetEventSummary(event, t)).toBe(expected)
        })
    })

    it('gives only the length of an occurrence when the rule sets the times', () => {
        const event = {
            start: '2026-12-03 00:00:00',
            end: '2026-12-03 23:59:59',
            freq: 'daily',
            bymonth: '6',
            bymonthday: '9,11,3',
            byday: 'MO',
            byhour: '9,23',
            byminute: '44',
            bysetpos: '1,-1'
        }
        expect(formatTimeSetEventSummary(event, t)).toBe('Every day in June, on days 3, 9, and 11 of the month, on Monday, ' +
            'at 09:44 and 23:44, only occurrences 1 and -1, for 1 day each, starting 2026-12-03')
        // the same after the start moved to the first time of the rule
        expect(formatTimeSetEventSummary({ ...event, start: '2029-06-11 09:44:00', end: '2029-06-12 09:43:59' }, t))
            .toContain('for 1 day each, starting 2029-06-11')
        expect(formatTimeSetEventSummary({ start: '2026-12-03 08:00:00', end: '2026-12-03 08:15:00', freq: 'hourly', byminute: '0,30' }, t))
            .toBe('Every hour at minutes 0 and 30, for 15 minutes each, starting 2026-12-03')
        expect(formatTimeSetEventSummary({ start: '2026-12-03 08:00:00', freq: 'daily', byhour: '9' }, t))
            .toBe('Every day at 09:00, starting 2026-12-03')
    })

    it('describes nothing without a valid start', () => {
        expect(formatTimeSetEventSummary({ start: '2026-12-03 8' }, t)).toBe('')
    })
})
