import {
    TIME_SET_EVENT_BY_LISTS,
    addTimeSetEventByValue,
    detectTimeSetEventMonthlyMode,
    detectTimeSetEventPreset,
    getTimeSetEventDateInfo,
    getTimeSetEventDurationPatch,
    getTimeSetEventEndPatch,
    getTimeSetEventFreqPatch,
    getTimeSetEventMonthlyModePatch,
    getTimeSetEventMonthlyModes,
    getTimeSetEventMoveStartPatch,
    getTimeSetEventPresetPatch,
    getTimeSetEventPresets,
    getTimeSetEventUploadErrorNumber,
    isTimeSetEventAllDay,
    isTimeSetEventRuleGuided,
    isValidTimeSetEventByDay,
    isValidTimeSetEventByList,
    isValidTimeSetEventDate,
    isValidTimeSetEventDuration,
    isValidTimeSetEventTime,
    parseTimeSetEventDuration,
    rebaseTimeSetEventRule,
    toTimeSetEventByValue,
    toTimeSetEventDuration,
    toTimeSetEventFormData,
    toTimeSetEventPayload
} from 'src/helpers/time-set-events'

const EMPTY_RULE = {
    interval: null,
    until: null,
    count: null,
    bysecond: null,
    byminute: null,
    byhour: null,
    byday: null,
    bymonthday: null,
    byyearday: null,
    byweekno: null,
    bymonth: null,
    bysetpos: null,
    wkst: null
}

// 2026-12-03 is the first Thursday of December, 2026-12-31 the last one
const FIRST_THURSDAY = '2026-12-03'
const LAST_THURSDAY = '2026-12-31'

function ruleForm (start, rule) {
    return toTimeSetEventFormData({ start: `${start} 08:00:00`, ...rule })
}

describe('toTimeSetEventFormData / toTimeSetEventPayload', () => {
    it('round-trips a repeating event', () => {
        const event = {
            start: '2026-12-01 09:00:00',
            end: '2026-12-01 17:00:00',
            duration: null,
            freq: 'monthly',
            interval: 2,
            until: null,
            count: 10,
            bysecond: null,
            byminute: '0,30',
            byhour: '9,17',
            byday: '1MO,-1FR',
            bymonthday: null,
            byyearday: null,
            byweekno: null,
            bymonth: '6,7,8',
            bysetpos: '-1',
            wkst: 'SU',
            comment: 'office'
        }
        const formData = toTimeSetEventFormData({ id: 3, time_set_id: 1, ...event })
        expect(formData).toMatchObject({
            startDate: '2026-12-01',
            startTime: '09:00:00',
            endMode: 'end',
            multiDay: false,
            endTime: '17:00:00',
            stopMode: 'count',
            byday: ['1MO', '-1FR'],
            byhour: ['9', '17']
        })
        expect(toTimeSetEventPayload(formData)).toEqual(event)
    })

    it('round-trips an event that ends on another day', () => {
        const formData = toTimeSetEventFormData({ start: '2026-12-24 18:00:00', end: '2026-12-26 23:59:59' })
        expect(formData).toMatchObject({ multiDay: true, endDate: '2026-12-26', endTime: '23:59:59' })
        expect(toTimeSetEventPayload(formData).end).toBe('2026-12-26 23:59:59')
    })

    it('puts the end on the start date unless the event spans several days', () => {
        const formData = toTimeSetEventFormData({ start: '2026-12-24 18:00:00', end: '2026-12-26 23:59:59' })
        formData.multiDay = false
        formData.startDate = '2026-12-25'
        expect(toTimeSetEventPayload(formData)).toMatchObject({
            start: '2026-12-25 18:00:00',
            end: '2026-12-25 23:59:59'
        })
    })

    it('sends no end without an end time', () => {
        const formData = toTimeSetEventFormData({ start: '2026-12-01 09:00:00' })
        expect(formData.endTime).toBeNull()
        expect(toTimeSetEventPayload(formData).end).toBeNull()
    })

    it('keeps the duration of an event that has one', () => {
        const formData = toTimeSetEventFormData({ start: '2026-12-01 09:00:00', duration: 'PT2H30M' })
        expect(formData).toMatchObject({
            endMode: 'duration',
            durationDays: null,
            durationHours: 2,
            durationMinutes: 30,
            durationSeconds: null
        })
        const payload = toTimeSetEventPayload(formData)
        expect(payload.duration).toBe('PT2H30M')
        expect(payload.end).toBeNull()
    })

    it('opens a duration with every part within its unit', () => {
        const formData = toTimeSetEventFormData({ start: '2026-12-01 09:00:00', duration: 'PT90M' })
        expect(formData).toMatchObject({ durationDays: null, durationHours: 1, durationMinutes: 30 })
        expect(toTimeSetEventPayload(formData).duration).toBe('PT1H30M')
        expect(toTimeSetEventFormData({ start: '2026-12-01 09:00:00', duration: 'P2W' }).durationDays).toBe(14)
    })

    it('keeps the time of an existing until and includes the whole day of a new one', () => {
        const formData = toTimeSetEventFormData({ start: '2026-12-01 09:00:00', freq: 'daily', until: '2027-01-01 00:00:00' })
        expect(formData).toMatchObject({ stopMode: 'until', untilDate: '2027-01-01', untilTime: '00:00:00' })
        expect(toTimeSetEventPayload(formData).until).toBe('2027-01-01 00:00:00')

        const newFormData = toTimeSetEventFormData({ start: '2026-12-01 09:00:00', freq: 'daily' })
        expect(newFormData.stopMode).toBe('never')
        newFormData.stopMode = 'until'
        newFormData.untilDate = '2027-01-31'
        expect(toTimeSetEventPayload(newFormData).until).toBe('2027-01-31 23:59:59')
    })

    it('sends every field, as null when cleared, because PUT replaces the event', () => {
        const formData = toTimeSetEventFormData({
            start: '2026-12-01 09:00:00',
            end: '2026-12-01 10:00:00',
            freq: 'weekly',
            byday: 'MO',
            comment: 'old'
        })
        formData.endTime = null
        formData.byday = []
        formData.comment = '  '
        expect(toTimeSetEventPayload(formData)).toEqual({
            start: '2026-12-01 09:00:00',
            end: null,
            duration: null,
            freq: 'weekly',
            ...EMPTY_RULE,
            comment: null
        })
    })

    it('only sends the field of the chosen end and stop modes', () => {
        const formData = toTimeSetEventFormData({ start: '2026-12-01 09:00:00', freq: 'daily' })
        Object.assign(formData, {
            endTime: '10:00:00',
            durationHours: 1,
            untilDate: '2027-01-01',
            count: '5'
        })

        formData.endMode = 'duration'
        formData.stopMode = 'count'
        let payload = toTimeSetEventPayload(formData)
        expect(payload).toMatchObject({ end: null, duration: 'PT1H', until: null, count: 5 })

        formData.endMode = 'end'
        formData.stopMode = 'until'
        payload = toTimeSetEventPayload(formData)
        expect(payload).toMatchObject({ end: '2026-12-01 10:00:00', duration: null, until: '2027-01-01 23:59:59', count: null })

        formData.stopMode = 'never'
        payload = toTimeSetEventPayload(formData)
        expect(payload).toMatchObject({ until: null, count: null })
    })

    it('drops every repeat field of an event without freq', () => {
        const formData = toTimeSetEventFormData({
            start: '2026-12-01 09:00:00',
            freq: 'weekly',
            interval: 2,
            count: 3,
            byday: 'MO',
            byhour: '9',
            wkst: 'SU'
        })
        formData.freq = null
        expect(toTimeSetEventPayload(formData)).toEqual({
            start: '2026-12-01 09:00:00',
            end: null,
            duration: null,
            freq: null,
            ...EMPTY_RULE,
            comment: null
        })
    })
})

describe('time set event durations', () => {
    it('splits a duration into days, hours, minutes and seconds', () => {
        expect(parseTimeSetEventDuration('PT2H30M')).toEqual({ days: 0, hours: 2, minutes: 30, seconds: 0 })
        expect(parseTimeSetEventDuration('P1DT12H')).toEqual({ days: 1, hours: 12, minutes: 0, seconds: 0 })
        expect(parseTimeSetEventDuration('P2W')).toEqual({ days: 14, hours: 0, minutes: 0, seconds: 0 })
        expect(parseTimeSetEventDuration('PT1M5S')).toEqual({ days: 0, hours: 0, minutes: 1, seconds: 5 })
        ;[null, '', 'PT', '8 hours'].forEach((value) => {
            expect(parseTimeSetEventDuration(value)).toBeNull()
        })
    })

    it('builds a duration the API accepts', () => {
        const cases = [
            [{ hours: 8 }, 'PT8H'],
            [{ hours: 2, minutes: 30 }, 'PT2H30M'],
            [{ days: 1, hours: 12 }, 'P1DT12H'],
            [{ days: 14 }, 'P14D'],
            [{ minutes: 0, seconds: 30 }, 'PT30S'],
            // the API wants every time unit between the first and the last
            [{ hours: 1, seconds: 30 }, 'PT1H0M30S'],
            [{ days: '1', hours: '', minutes: null }, 'P1D']
        ]
        cases.forEach(([parts, expected]) => {
            expect(toTimeSetEventDuration(parts)).toBe(expected)
            expect(isValidTimeSetEventDuration(expected)).toBe(true)
        })
    })

    it('builds no duration from nothing or from parts that are not whole numbers of 0 or more', () => {
        ;[{}, { hours: 0 }, { hours: -1 }, { minutes: 1.5 }, { days: 'x' }].forEach((parts) => {
            expect(toTimeSetEventDuration(parts)).toBeNull()
        })
    })
    it('turns the end into the duration of the same window', () => {
        const formData = toTimeSetEventFormData({ start: '2026-12-03 08:00:00', end: '2026-12-03 17:30:00' })
        expect(getTimeSetEventDurationPatch(formData)).toEqual({
            durationDays: null,
            durationHours: 9,
            durationMinutes: 30,
            durationSeconds: null
        })
        const severalDays = toTimeSetEventFormData({ start: '2026-12-24 18:00:00', end: '2026-12-26 23:59:59' })
        expect(getTimeSetEventDurationPatch(severalDays)).toEqual({
            durationDays: 2,
            durationHours: 5,
            durationMinutes: 59,
            durationSeconds: 59
        })
        const endBeforeStart = toTimeSetEventFormData({ start: '2026-12-03 08:00:00', end: '2026-12-03 07:00:00' })
        expect(getTimeSetEventDurationPatch(endBeforeStart)).toBeNull()
        expect(getTimeSetEventDurationPatch(toTimeSetEventFormData({ start: '2026-12-03 08:00:00' }))).toBeNull()
    })

    it('turns the duration into the end of the same window', () => {
        const formData = toTimeSetEventFormData({ start: '2026-12-03 08:00:00', duration: 'PT9H30M' })
        expect(getTimeSetEventEndPatch(formData)).toEqual({ endDate: '2026-12-03', endTime: '17:30:00', multiDay: false })
        // past midnight, and across the end of the year
        formData.startDate = '2026-12-31'
        formData.startTime = '22:00:00'
        formData.durationHours = 3
        formData.durationMinutes = null
        expect(getTimeSetEventEndPatch(formData)).toEqual({ endDate: '2027-01-01', endTime: '01:00:00', multiDay: true })
        formData.durationHours = null
        expect(getTimeSetEventEndPatch(formData)).toBeNull()
    })

    it('tells an event that covers whole days', () => {
        expect(isTimeSetEventAllDay(toTimeSetEventFormData({ start: '2026-12-25 00:00:00', end: '2026-12-25 23:59:59' })))
            .toBe(true)
        expect(isTimeSetEventAllDay(toTimeSetEventFormData({ start: '2026-12-24 00:00:00', end: '2026-12-26 23:59:59' })))
            .toBe(true)
        expect(isTimeSetEventAllDay(toTimeSetEventFormData({ start: '2026-12-25 00:00:00', end: '2026-12-25 17:00:00' })))
            .toBe(false)
        expect(isTimeSetEventAllDay(toTimeSetEventFormData({ start: '2026-12-25 00:00:00', duration: 'P1D' })))
            .toBe(false)
    })
})

describe('time set event validators', () => {
    it('accepts the durations the API accepts', () => {
        ['PT30M', 'PT8H', 'P1D', 'P2W', 'PT2H30M', 'P1DT12H', '', null].forEach((value) => {
            expect(isValidTimeSetEventDuration(value)).toBe(true)
        })
        ;['1H', 'P', 'PT', '-PT1H', 'P1W2D', 'PT1H2'].forEach((value) => {
            expect(isValidTimeSetEventDuration(value)).toBe(false)
        })
    })

    it('accepts weekdays with an optional ordinal', () => {
        expect(isValidTimeSetEventByDay(['MO', '1MO', '-1FR', '+2TU', '53SU'])).toBe(true)
        expect(isValidTimeSetEventByDay(['mo'])).toBe(false)
        expect(isValidTimeSetEventByDay(['0MO'])).toBe(false)
        expect(isValidTimeSetEventByDay(['54MO'])).toBe(false)
        expect(isValidTimeSetEventByDay([])).toBe(true)
    })

    it('checks the by lists against their ranges', () => {
        const { byhour, bymonthday } = TIME_SET_EVENT_BY_LISTS
        expect(isValidTimeSetEventByList(['0', '23'], byhour)).toBe(true)
        expect(isValidTimeSetEventByList(['24'], byhour)).toBe(false)
        expect(isValidTimeSetEventByList(['-1'], byhour)).toBe(false)
        expect(isValidTimeSetEventByList(['1', '-1', '-31'], bymonthday)).toBe(true)
        expect(isValidTimeSetEventByList(['0'], bymonthday)).toBe(false)
        expect(isValidTimeSetEventByList(['x'], bymonthday)).toBe(false)
    })

    it('accepts only real dates and times', () => {
        expect(isValidTimeSetEventDate('2028-02-29')).toBe(true)
        ;['2027-02-29', '2026-13-01', '2026-12-3', '', null].forEach((value) => {
            expect(isValidTimeSetEventDate(value)).toBe(false)
        })
        expect(isValidTimeSetEventTime('23:59:59')).toBe(true)
        ;['24:00:00', '08:00', '08:60:00', null].forEach((value) => {
            expect(isValidTimeSetEventTime(value)).toBe(false)
        })
    })
})

describe('getTimeSetEventDateInfo', () => {
    it('finds the weekday and which of its kind it is in the month', () => {
        expect(getTimeSetEventDateInfo(FIRST_THURSDAY))
            .toEqual({ weekday: 'TH', day: 3, month: 12, position: 1, isLast: false })
        expect(getTimeSetEventDateInfo(LAST_THURSDAY))
            .toEqual({ weekday: 'TH', day: 31, month: 12, position: 5, isLast: true })
        expect(getTimeSetEventDateInfo('2026-02-23'))
            .toMatchObject({ weekday: 'MO', position: 4, isLast: true })
        expect(getTimeSetEventDateInfo('2026-11-29')).toMatchObject({ weekday: 'SU' })
        expect(getTimeSetEventDateInfo('2026-12')).toBeNull()
    })
})

describe('time set event presets', () => {
    it('offers the presets that fit the start date', () => {
        expect(getTimeSetEventPresets(FIRST_THURSDAY))
            .toEqual(['none', 'daily', 'weekdays', 'weekly', 'monthlyDay', 'monthlyWeekday', 'yearly'])
        expect(getTimeSetEventPresets(LAST_THURSDAY))
            .toEqual(['none', 'daily', 'weekdays', 'weekly', 'monthlyDay', 'monthlyLastWeekday', 'yearly'])
        expect(getTimeSetEventPresets('2026-02-23')).toContain('monthlyWeekday')
        expect(getTimeSetEventPresets('2026-02-23')).toContain('monthlyLastWeekday')
        expect(getTimeSetEventPresets(null)).toEqual(['none', 'daily', 'weekdays'])
    })

    it('sets the rule of a preset and clears everything else', () => {
        expect(getTimeSetEventPresetPatch('monthlyWeekday', FIRST_THURSDAY)).toEqual({
            freq: 'monthly',
            interval: null,
            wkst: null,
            byday: ['1TH'],
            bysecond: [],
            byminute: [],
            byhour: [],
            bymonthday: [],
            byyearday: [],
            byweekno: [],
            bymonth: [],
            bysetpos: []
        })
        expect(getTimeSetEventPresetPatch('yearly', FIRST_THURSDAY))
            .toMatchObject({ freq: 'yearly', bymonth: ['12'], bymonthday: ['3'], byday: [] })
        expect(getTimeSetEventPresetPatch('none', null)).toMatchObject({ freq: null })
        expect(getTimeSetEventPresetPatch('monthlyWeekday', LAST_THURSDAY)).toBeNull()
    })

    it('recognises every preset it sets', () => {
        getTimeSetEventPresets(FIRST_THURSDAY).forEach((preset) => {
            const formData = ruleForm(FIRST_THURSDAY, {})
            Object.assign(formData, getTimeSetEventPresetPatch(preset, FIRST_THURSDAY))
            expect(detectTimeSetEventPreset(formData, FIRST_THURSDAY)).toBe(preset)
        })
    })

    it('recognises a preset whatever the order of the weekdays', () => {
        const formData = ruleForm(FIRST_THURSDAY, { freq: 'weekly', byday: 'FR,MO,TU,WE,TH' })
        expect(detectTimeSetEventPreset(formData, FIRST_THURSDAY)).toBe('weekdays')
    })

    it('calls any other rule custom', () => {
        const custom = [
            { freq: 'weekly', byday: 'MO', interval: 2 },
            { freq: 'weekly', byday: '1MO' },
            { freq: 'weekly', byday: 'MO', byhour: '9' },
            { freq: 'weekly' },
            { freq: 'daily', byhour: '9' },
            { freq: 'daily', wkst: 'SU' },
            { freq: 'hourly' }
        ]
        custom.forEach((rule) => {
            expect(detectTimeSetEventPreset(ruleForm(FIRST_THURSDAY, rule), FIRST_THURSDAY)).toBe('custom')
        })
    })

    it('keeps the weekly preset for any set of weekdays', () => {
        expect(detectTimeSetEventPreset(ruleForm(FIRST_THURSDAY, { freq: 'weekly', byday: 'MO,WE,FR' }), FIRST_THURSDAY))
            .toBe('weekly')
        // not only the weekday of the start date
        expect(detectTimeSetEventPreset(ruleForm(FIRST_THURSDAY, { freq: 'weekly', byday: 'MO' }), FIRST_THURSDAY))
            .toBe('weekly')
    })

    it('ignores the end of the repetition', () => {
        const formData = ruleForm(FIRST_THURSDAY, { freq: 'daily', count: 5 })
        expect(detectTimeSetEventPreset(formData, FIRST_THURSDAY)).toBe('daily')
    })
})

describe('time set event monthly modes', () => {
    it('offers the modes that fit the start date', () => {
        expect(getTimeSetEventMonthlyModes(FIRST_THURSDAY)).toEqual(['day', 'weekday', 'lastDay'])
        expect(getTimeSetEventMonthlyModes(LAST_THURSDAY)).toEqual(['day', 'lastWeekday', 'lastDay'])
        expect(getTimeSetEventMonthlyModes('')).toEqual([])
    })

    it('sets and recognises each mode', () => {
        getTimeSetEventMonthlyModes(LAST_THURSDAY).forEach((mode) => {
            const formData = ruleForm(LAST_THURSDAY, { freq: 'monthly' })
            Object.assign(formData, getTimeSetEventMonthlyModePatch(mode, LAST_THURSDAY))
            expect(detectTimeSetEventMonthlyMode(formData, LAST_THURSDAY)).toBe(mode)
        })
        expect(getTimeSetEventMonthlyModePatch('lastDay', FIRST_THURSDAY)).toMatchObject({ bymonthday: ['-1'], byday: [] })
    })

    it('finds no mode for other monthly rules', () => {
        const formData = ruleForm(FIRST_THURSDAY, { freq: 'monthly', bymonthday: '1,15' })
        expect(detectTimeSetEventMonthlyMode(formData, FIRST_THURSDAY)).toBeNull()
    })
})

describe('getTimeSetEventFreqPatch', () => {
    it('starts each frequency from the start date', () => {
        expect(getTimeSetEventFreqPatch('weekly', FIRST_THURSDAY)).toMatchObject({ freq: 'weekly', byday: ['TH'], bymonthday: [] })
        expect(getTimeSetEventFreqPatch('monthly', FIRST_THURSDAY)).toMatchObject({ freq: 'monthly', bymonthday: ['3'], byday: [] })
        expect(getTimeSetEventFreqPatch('yearly', FIRST_THURSDAY)).toMatchObject({ bymonth: ['12'], bymonthday: ['3'] })
        expect(getTimeSetEventFreqPatch('hourly', FIRST_THURSDAY)).toMatchObject({ freq: 'hourly', byday: [], bymonthday: [] })
        expect(getTimeSetEventFreqPatch('weekly', null)).toMatchObject({ freq: 'weekly', byday: [] })
    })
})

describe('isTimeSetEventRuleGuided', () => {
    it('accepts the rules the controls can show', () => {
        const guided = [
            {},
            { freq: 'daily' },
            { freq: 'weekly', byday: 'MO,WE', interval: 2, count: 4 },
            { freq: 'monthly' },
            { freq: 'monthly', byday: '1TH' },
            { freq: 'monthly', bymonthday: '-1' },
            { freq: 'yearly' },
            { freq: 'yearly', bymonth: '12', bymonthday: '3' }
        ]
        guided.forEach((rule) => {
            expect(isTimeSetEventRuleGuided(ruleForm(FIRST_THURSDAY, rule), FIRST_THURSDAY)).toBe(true)
        })
    })

    it('needs the expert fields for any other rule', () => {
        const expert = [
            { freq: 'daily', byhour: '9' },
            { freq: 'weekly', byday: '1MO' },
            { freq: 'weekly', byday: 'MO', wkst: 'SU' },
            { freq: 'monthly', byday: 'MO,TU,WE,TH,FR', bysetpos: '-1' },
            { freq: 'monthly', bymonthday: '15' },
            { freq: 'yearly', bymonth: '6' }
        ]
        expert.forEach((rule) => {
            expect(isTimeSetEventRuleGuided(ruleForm(FIRST_THURSDAY, rule), FIRST_THURSDAY)).toBe(false)
        })
    })
})

describe('rebaseTimeSetEventRule', () => {
    it('moves a rule built from the start date to the new one', () => {
        expect(rebaseTimeSetEventRule(ruleForm(FIRST_THURSDAY, { freq: 'weekly', byday: 'TH' }), FIRST_THURSDAY, '2026-12-07'))
            .toMatchObject({ byday: ['MO'] })
        expect(rebaseTimeSetEventRule(ruleForm(FIRST_THURSDAY, { freq: 'monthly', byday: '1TH' }), FIRST_THURSDAY, '2026-12-15'))
            .toMatchObject({ byday: ['3TU'], bymonthday: [] })
        expect(rebaseTimeSetEventRule(ruleForm(FIRST_THURSDAY, { freq: 'monthly', bymonthday: '3' }), FIRST_THURSDAY, '2026-12-15'))
            .toMatchObject({ bymonthday: ['15'], byday: [] })
        expect(rebaseTimeSetEventRule(ruleForm(FIRST_THURSDAY, { freq: 'yearly', bymonth: '12', bymonthday: '3' }), FIRST_THURSDAY, '2027-01-06'))
            .toMatchObject({ bymonth: ['1'], bymonthday: ['6'] })
    })

    it('falls back to the day of the month when the new date has no such weekday', () => {
        expect(rebaseTimeSetEventRule(ruleForm(FIRST_THURSDAY, { freq: 'monthly', byday: '1TH' }), FIRST_THURSDAY, LAST_THURSDAY))
            .toMatchObject({ byday: [], bymonthday: ['31'] })
    })

    it('leaves rules alone that do not depend on the start date', () => {
        const unchanged = [
            { freq: 'weekly', byday: 'MO,TU,WE,TH,FR' },
            { freq: 'weekly', byday: 'MO' },
            { freq: 'monthly', bymonthday: '-1' },
            { freq: 'daily' },
            {}
        ]
        unchanged.forEach((rule) => {
            expect(rebaseTimeSetEventRule(ruleForm(FIRST_THURSDAY, rule), FIRST_THURSDAY, '2026-12-07')).toBeNull()
        })
        expect(rebaseTimeSetEventRule(ruleForm(FIRST_THURSDAY, { freq: 'weekly', byday: 'TH' }), FIRST_THURSDAY, '2026-12')).toBeNull()
    })
})

describe('toTimeSetEventByValue', () => {
    it('writes a typed value the way the API stores it', () => {
        expect(toTimeSetEventByValue('bymonthday', ' 03 ')).toBe('3')
        expect(toTimeSetEventByValue('bymonthday', '+3')).toBe('3')
        expect(toTimeSetEventByValue('bymonthday', '-1')).toBe('-1')
        expect(toTimeSetEventByValue('byhour', '0')).toBe('0')
        expect(toTimeSetEventByValue('byday', '1mo')).toBe('1MO')
        expect(toTimeSetEventByValue('byday', '+2fr')).toBe('2FR')
        expect(toTimeSetEventByValue('byday', '-1fr')).toBe('-1FR')
    })

    it('refuses what the list does not accept', () => {
        expect(toTimeSetEventByValue('bymonthday', '99')).toBeNull()
        expect(toTimeSetEventByValue('bymonthday', '0')).toBeNull()
        expect(toTimeSetEventByValue('bymonthday', '-32')).toBeNull()
        expect(toTimeSetEventByValue('byhour', '-1')).toBeNull()
        expect(toTimeSetEventByValue('bymonth', '13')).toBeNull()
        expect(toTimeSetEventByValue('bymonth', '1.5')).toBeNull()
        expect(toTimeSetEventByValue('byday', 'XX')).toBeNull()
        expect(toTimeSetEventByValue('byday', '')).toBeNull()
        expect(toTimeSetEventByValue('unknown', '1')).toBeNull()
    })
})

describe('getTimeSetEventMoveStartPatch', () => {
    it('moves the start and keeps the length of the occurrence', () => {
        const formData = toTimeSetEventFormData({ start: '2026-12-03 00:00:00', end: '2026-12-03 23:59:59', freq: 'daily' })
        expect(getTimeSetEventMoveStartPatch(formData, '2029-06-11 09:44:00')).toEqual({
            startDate: '2029-06-11',
            startTime: '09:44:00',
            endDate: '2029-06-12',
            endTime: '09:43:59',
            multiDay: true
        })
        const duration = toTimeSetEventFormData({ start: '2026-12-03 08:00:00', duration: 'PT1H', freq: 'daily' })
        expect(getTimeSetEventMoveStartPatch(duration, '2026-12-04 08:00:00')).toEqual({ startDate: '2026-12-04', startTime: '08:00:00' })
    })
})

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

describe('addTimeSetEventByValue', () => {
    it('adds a typed value the way the API stores it', () => {
        expect(addTimeSetEventByValue(['1'], 'bysetpos', '+3')).toEqual(['1', '3'])
        expect(addTimeSetEventByValue(['1'], 'byyearday', ' -01 ')).toEqual(['1', '-1'])
        expect(addTimeSetEventByValue(undefined, 'bysetpos', '-1')).toEqual(['-1'])
    })

    it('adds a value only once', () => {
        expect(addTimeSetEventByValue(['-1', '2'], 'bysetpos', '-01')).toEqual(['-1', '2'])
    })

    it('does not change the list it is given', () => {
        const values = ['1']
        addTimeSetEventByValue(values, 'bysetpos', '2')
        expect(values).toEqual(['1'])
    })

    it('refuses what the list does not accept', () => {
        expect(addTimeSetEventByValue(['1'], 'bysetpos', '400')).toBeNull()
        expect(addTimeSetEventByValue(['1'], 'byyearday', '0')).toBeNull()
        expect(addTimeSetEventByValue(['1'], 'byyearday', 'abc')).toBeNull()
        expect(addTimeSetEventByValue(['1'], 'bysetpos', '')).toBeNull()
    })
})
