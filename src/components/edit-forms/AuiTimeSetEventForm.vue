<template>
    <aui-base-form
        class="q-pa-md"
    >
        <slot
            name="actions"
            :loading="loading"
            :has-unsaved-data="hasUnsavedData"
            :has-invalid-data="hasInvalidData"
            :reset="resetForm"
            :submit="submit"
        />
        <div
            class="row"
        >
            <div
                class="col-12 col-lg-9 column q-gutter-y-lg"
            >
                <q-input
                    v-model="formData.comment"
                    clearable
                    dense
                    :label="$t('Comment')"
                    data-cy="timeset-event-comment"
                    :disable="loading"
                />
                <section>
                    <div
                        class="text-subtitle1 text-weight-medium q-mb-xs"
                    >
                        {{ hasFreq ? $t('First occurrence') : $t('When') }}
                        <span
                            class="text-caption text-grey-7 q-ml-sm"
                        >
                            {{ $t('Platform time') }}
                        </span>
                    </div>
                    <div
                        class="row q-col-gutter-md"
                    >
                        <div
                            :class="windowColumnClass"
                        >
                            <aui-input-date
                                :model-value="formData.startDate"
                                class="aui-required"
                                dense
                                :label="showEndDate ? $t('Start date') : $t('Date')"
                                data-cy="timeset-event-start-date"
                                :error="hasFieldError('startDate')"
                                :error-message="getFieldError('startDate')"
                                :disable="loading"
                                @update:model-value="setStartDate"
                            />
                        </div>
                        <div
                            v-if="!allDay"
                            :class="windowColumnClass"
                        >
                            <aui-input-time
                                v-model="formData.startTime"
                                class="aui-required"
                                dense
                                :label="$t('From')"
                                data-cy="timeset-event-start-time"
                                :error="hasFieldError('startTime')"
                                :error-message="getFieldError('startTime')"
                                :disable="loading"
                            />
                        </div>
                        <div
                            v-if="showEndDate"
                            :class="windowColumnClass"
                        >
                            <aui-input-date
                                v-model="formData.endDate"
                                class="aui-required"
                                dense
                                :label="hasFreq ? $t('Occurrence ends on') : $t('End date')"
                                data-cy="timeset-event-end-date"
                                :error="hasFieldError('endDate')"
                                :error-message="getFieldError('endDate')"
                                :disable="loading"
                            />
                        </div>
                        <div
                            v-if="!allDay && formData.endMode === 'end'"
                            :class="windowColumnClass"
                        >
                            <aui-input-time
                                v-model="formData.endTime"
                                clearable
                                dense
                                :label="$t('To')"
                                data-cy="timeset-event-end-time"
                                :error="hasFieldError('endTime')"
                                :error-message="getFieldError('endTime')"
                                :disable="loading"
                            />
                        </div>
                        <div
                            v-if="formData.endMode === 'duration'"
                            class="col-md-5 col-xs-12"
                            data-cy="timeset-event-duration"
                        >
                            <div
                                class="row no-wrap q-col-gutter-sm"
                            >
                                <div
                                    v-for="part in durationParts"
                                    :key="part.field"
                                    class="col"
                                >
                                    <q-input
                                        v-model.number="formData[part.field]"
                                        type="number"
                                        min="0"
                                        :max="part.max"
                                        dense
                                        placeholder="0"
                                        hide-bottom-space
                                        :label="part.label"
                                        :data-cy="`timeset-event-${part.field}`"
                                        :error="hasFieldError(part.field)"
                                        :disable="loading"
                                    />
                                </div>
                            </div>
                            <div
                                v-if="durationError"
                                class="text-caption text-negative q-mt-xs"
                            >
                                {{ durationError }}
                            </div>
                        </div>
                    </div>
                    <div
                        v-if="hasRuleTimes"
                        class="text-caption text-grey-8 q-mt-xs"
                        data-cy="timeset-event-rule-times-hint"
                    >
                        {{ $t('The rule sets when the occurrences start: From is the first one, and From to To is how long each lasts') }}
                    </div>
                    <div
                        class="row items-center q-gutter-x-md q-mt-xs"
                    >
                        <q-checkbox
                            v-if="formData.endMode === 'end'"
                            :model-value="allDay"
                            dense
                            :label="$t('All day')"
                            data-cy="timeset-event-all-day"
                            :disable="loading"
                            @update:model-value="setAllDay"
                        />
                        <q-checkbox
                            v-if="formData.endMode === 'end'"
                            :model-value="formData.multiDay"
                            dense
                            :label="hasFreq ? $t('Each occurrence ends on another day') : $t('Ends on another day')"
                            data-cy="timeset-event-multi-day"
                            :disable="loading"
                            @update:model-value="setMultiDay"
                        />
                        <q-btn
                            v-if="!allDay"
                            flat
                            dense
                            no-caps
                            color="primary"
                            :label="formData.endMode === 'end' ? $t('Set a duration instead') : $t('Set an end time instead')"
                            data-cy="timeset-event-end-mode"
                            :disable="loading"
                            @click="toggleEndMode"
                        />
                    </div>
                </section>
                <section>
                    <div
                        class="text-subtitle1 text-weight-medium q-mb-xs"
                    >
                        {{ $t('Repeat') }}
                    </div>
                    <div
                        class="row q-col-gutter-md"
                    >
                        <div
                            class="col-md-6 col-xs-12"
                        >
                            <q-select
                                v-model="preset"
                                dense
                                emit-value
                                map-options
                                :options="presetOptions"
                                :label="$t('Repeat')"
                                data-cy="timeset-event-preset"
                                :disable="loading"
                            />
                        </div>
                    </div>
                    <div
                        v-if="preset === 'custom' || formData.freq === 'weekly'"
                        class="q-mt-md q-pa-md rounded-borders bg-grey-2"
                        data-cy="timeset-event-custom"
                    >
                        <div
                            v-if="preset === 'custom'"
                            class="row items-start q-col-gutter-md q-mb-sm"
                        >
                            <div
                                class="col-auto self-center"
                            >
                                {{ $t('Every') }}
                            </div>
                            <div
                                class="col-3 col-sm-2"
                            >
                                <q-input
                                    v-model.number="formData.interval"
                                    type="number"
                                    min="1"
                                    dense
                                    placeholder="1"
                                    data-cy="timeset-event-interval"
                                    :error="hasFieldError('interval')"
                                    :error-message="getFieldError('interval')"
                                    :disable="loading"
                                />
                            </div>
                            <div
                                class="col-6 col-sm-3"
                            >
                                <q-select
                                    :model-value="formData.freq"
                                    dense
                                    emit-value
                                    map-options
                                    :options="unitOptions"
                                    data-cy="timeset-event-freq"
                                    :disable="loading"
                                    @update:model-value="setFreq"
                                />
                            </div>
                        </div>
                        <div
                            v-if="formData.freq === 'weekly'"
                        >
                            <div
                                class="text-caption text-grey-8"
                            >
                                {{ $t('On') }}
                            </div>
                            <div
                                class="row q-gutter-x-md"
                            >
                                <q-checkbox
                                    v-for="weekday in weekdayOptions"
                                    :key="weekday.value"
                                    :model-value="isWeekdaySelected(weekday.value)"
                                    :label="weekday.label"
                                    dense
                                    :data-cy="`timeset-event-weekday-${weekday.value}`"
                                    :disable="loading || isLastWeekday(weekday.value)"
                                    @update:model-value="toggleWeekday(weekday.value)"
                                />
                            </div>
                            <div
                                v-if="!formData.byday.length"
                                class="text-caption text-grey-8 q-mt-xs"
                            >
                                {{ $t('No weekday selected: the weekday of the start date') }}
                            </div>
                        </div>
                        <q-option-group
                            v-if="preset === 'custom' && formData.freq === 'monthly'"
                            :model-value="monthlyMode"
                            class="q-mt-sm"
                            dense
                            :options="monthlyModeOptions"
                            data-cy="timeset-event-monthly-mode"
                            :disable="loading"
                            @update:model-value="setMonthlyMode"
                        />
                        <div
                            v-if="preset === 'custom' && formData.freq === 'monthly' && !monthlyMode"
                            class="text-caption text-grey-8 q-mt-xs"
                        >
                            {{ $t('The days are set in the expert rule fields') }}
                        </div>
                        <div
                            v-if="preset === 'custom' && formData.freq === 'yearly' && yearlyDateText"
                            class="q-mt-sm"
                        >
                            {{ yearlyDateText }}
                        </div>
                    </div>
                    <div
                        v-if="hasFreq"
                        class="row items-start q-col-gutter-md q-mt-sm"
                    >
                        <div
                            class="col-auto self-center"
                        >
                            {{ $t('Ends') }}
                        </div>
                        <div
                            class="col-auto"
                        >
                            <q-option-group
                                v-model="formData.stopMode"
                                inline
                                dense
                                class="q-mt-sm"
                                :options="stopModeOptions"
                                data-cy="timeset-event-stop-mode"
                                :disable="loading"
                            />
                        </div>
                        <div
                            v-if="formData.stopMode === 'until'"
                            class="col-md-3 col-xs-12"
                        >
                            <aui-input-date
                                v-model="formData.untilDate"
                                class="aui-required"
                                dense
                                :label="$t('Last day')"
                                data-cy="timeset-event-until"
                                :error="hasFieldError('untilDate')"
                                :error-message="getFieldError('untilDate')"
                                :disable="loading"
                            />
                        </div>
                        <div
                            v-if="formData.stopMode === 'count'"
                            class="col-md-2 col-xs-12"
                        >
                            <q-input
                                v-model.number="formData.count"
                                class="aui-required"
                                type="number"
                                min="1"
                                dense
                                :label="$t('Times')"
                                data-cy="timeset-event-count"
                                :error="hasFieldError('count')"
                                :error-message="getFieldError('count')"
                                :disable="loading"
                            />
                        </div>
                    </div>
                </section>
                <q-banner
                    v-if="summary"
                    class="bg-grey-3"
                    dense
                    rounded
                    data-cy="timeset-event-summary"
                >
                    <template
                        #avatar
                    >
                        <q-icon
                            name="info"
                            color="primary"
                        />
                    </template>
                    {{ summary }}
                </q-banner>
                <q-banner
                    v-if="isOverlapping"
                    class="bg-orange-1 text-grey-9"
                    dense
                    rounded
                    inline-actions
                    data-cy="timeset-event-overlap-warning"
                >
                    <template
                        #avatar
                    >
                        <q-icon
                            name="warning"
                            color="warning"
                        />
                    </template>
                    <div
                        class="text-weight-medium"
                    >
                        {{ $t('Each occurrence lasts longer than the time between occurrences, so they overlap') }}
                    </div>
                    <template
                        v-if="repeatUntilPatch"
                    >
                        <div
                            class="q-mt-xs"
                        >
                            {{ $t('Did you mean {date} as the last day of the series?', { date: repeatUntilPatch.untilDate }) }}
                        </div>
                        <div
                            class="text-caption text-grey-8"
                            data-cy="timeset-event-repeat-until-preview"
                        >
                            {{ $t('After the fix:') }} {{ repeatUntilPreview }}
                        </div>
                    </template>
                    <template
                        v-if="repeatUntilPatch"
                        #action
                    >
                        <q-btn
                            outline
                            no-caps
                            color="primary"
                            :label="$t('Try to fix it')"
                            data-cy="timeset-event-repeat-until"
                            :disable="loading"
                            @click="applyRepeatUntil"
                        />
                    </template>
                </q-banner>
                <q-banner
                    v-if="startCheck"
                    class="bg-orange-1 text-grey-9"
                    dense
                    rounded
                    inline-actions
                    data-cy="timeset-event-start-warning"
                >
                    <template
                        #avatar
                    >
                        <q-icon
                            name="warning"
                            color="warning"
                        />
                    </template>
                    <div
                        class="text-weight-medium"
                    >
                        {{ startCheckText }}
                    </div>
                    <div
                        v-if="moveStartPatch"
                        class="q-mt-xs text-caption text-grey-8"
                        data-cy="timeset-event-move-start-preview"
                    >
                        {{ $t('After the fix:') }} {{ moveStartPreview }}
                    </div>
                    <template
                        v-if="moveStartPatch"
                        #action
                    >
                        <q-btn
                            outline
                            no-caps
                            color="primary"
                            :label="$t('Try to fix it')"
                            data-cy="timeset-event-move-start"
                            :disable="loading"
                            @click="moveStart"
                        />
                    </template>
                </q-banner>
                <q-expansion-item
                    v-if="hasFreq"
                    v-model="showAdvanced"
                    dense
                    icon="tune"
                    :label="$t('Expert rule fields')"
                    :caption="$t('All iCalendar recurrence fields, for rules the controls above cannot express')"
                    data-cy="timeset-event-advanced"
                >
                    <div
                        class="row q-col-gutter-md q-pa-sm"
                    >
                        <div
                            v-for="list in byListFields"
                            :key="list.field"
                            class="col-md-6 col-xs-12"
                        >
                            <q-select
                                v-model="formData[list.field]"
                                multiple
                                use-chips
                                use-input
                                input-debounce="0"
                                hide-dropdown-icon
                                emit-value
                                map-options
                                dense
                                :options="list.options"
                                :label="list.label"
                                :hint="getByListHint(list)"
                                :data-cy="`timeset-event-${list.field}`"
                                :error="!!getByListError(list.field)"
                                :error-message="getByListError(list.field)"
                                :disable="loading"
                                @new-value="(text, done) => addByValue(list.field, text, done)"
                                @input-value="(text) => onByInput(list.field, text)"
                                @blur="addTypedByValue(list.field)"
                            />
                        </div>
                        <div
                            class="col-md-6 col-xs-12"
                        >
                            <q-select
                                v-model="formData.wkst"
                                clearable
                                emit-value
                                map-options
                                dense
                                :options="weekdayOptions"
                                :label="$t('Week starts on')"
                                :hint="$t('Monday if empty')"
                                data-cy="timeset-event-wkst"
                                :disable="loading"
                            />
                        </div>
                    </div>
                </q-expansion-item>
            </div>
        </div>
    </aui-base-form>
</template>

<script setup>
import { helpers } from '@vuelidate/validators'
import AuiBaseForm from 'components/edit-forms/AuiBaseForm'
import AuiInputDate from 'components/input/AuiInputDate'
import AuiInputTime from 'components/input/AuiInputTime'
import { date } from 'quasar'
import { useBaseForm } from 'src/composables/useBaseForm'
import {
    formatTimeSetEventByDay,
    formatTimeSetEventSummary,
    getTimeSetEventWeekdayNames
} from 'src/helpers/time-set-event-format'
import {
    TIME_SET_EVENT_START_SEARCH_YEARS,
    canTimeSetEventLastDays,
    getTimeSetEventByListConflict,
    getTimeSetEventRepeatUntilPatch,
    getTimeSetEventSetPosEffect,
    getTimeSetEventStartCheck,
    hasTimeSetEventRuleTimes,
    isTimeSetEventOverlapping
} from 'src/helpers/time-set-event-rules'
import {
    TIME_SET_EVENT_BY_FIELDS,
    TIME_SET_EVENT_BY_LISTS,
    TIME_SET_EVENT_DAY_END,
    TIME_SET_EVENT_DAY_START,
    TIME_SET_EVENT_WEEKDAYS,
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
    isTimeSetEventAllDay,
    isTimeSetEventEndBeforeStart,
    isTimeSetEventRuleGuided,
    isValidTimeSetEventByDay,
    isValidTimeSetEventByList,
    isValidTimeSetEventDate,
    isValidTimeSetEventTime,
    rebaseTimeSetEventRule,
    toTimeSetEventByValue,
    toTimeSetEventDuration,
    toTimeSetEventFormData,
    toTimeSetEventPayload
} from 'src/helpers/time-set-events'
import { errorMessages } from 'src/validators'
import {
    computed,
    ref,
    watch
} from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ name: 'AuiTimeSetEventForm' })

const props = defineProps({
    initialFormData: {
        type: Object,
        default: undefined
    },
    loading: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['has-unsaved-data', 'has-invalid-data', 'submit'])

const { t, locale } = useI18n()

// a new event starts as the whole of today
const today = date.formatDate(new Date(), 'YYYY-MM-DD')
const initialData = computed(() => toTimeSetEventFormData(props.initialFormData ?? {
    start: `${today} ${TIME_SET_EVENT_DAY_START}`,
    end: `${today} ${TIME_SET_EVENT_DAY_END}`
}))

function isEmpty (value) {
    return value === undefined || value === null || value === ''
}

function isPositiveInteger (value) {
    return isEmpty(value) || (Number.isInteger(Number(value)) && Number(value) >= 1)
}

function isNonNegativeInteger (value) {
    return isEmpty(value) || (Number.isInteger(Number(value)) && Number(value) >= 0)
}

const DURATION_LIMITS = {
    durationDays: null,
    durationHours: 23,
    durationMinutes: 59,
    durationSeconds: 59
}
const DURATION_FIELDS = Object.keys(DURATION_LIMITS)

const byDayMessage = t('Use weekdays like MO, 1MO or -1FR')
const endBeforeStartMessage = t('The end must not be before the start')
const untilBeforeStartMessage = t('The last day must not be before the start date')
const durationPartMessage = t('Must be a whole number of 0 or more')
const durationEmptyMessage = t('The duration must be longer than zero')
const positiveIntegerMessage = t('Must be a whole number of 1 or more')
const requiredMessage = t('Input is required')
const dateMessage = t('Use a date like 2026-12-31')
const timeMessage = t('Use a time like 08:30:00')

function endBeforeStart (form) {
    return isTimeSetEventEndBeforeStart(toTimeSetEventPayload(form))
}

// every part is checked on its own, and together they must make a duration
function durationValidations () {
    const validations = {}
    DURATION_FIELDS.forEach((field) => {
        const max = DURATION_LIMITS[field]
        const rangeMessage = max === null ? durationPartMessage : t('Values must be from {min} to {max}', { min: 0, max })
        validations[field] = {
            wholeNumber: helpers.withMessage(rangeMessage,
                (value, form) => form.endMode !== 'duration' ||
                    (isNonNegativeInteger(value) && (max === null || isEmpty(value) || Number(value) <= max))),
            notEmpty: helpers.withMessage(durationEmptyMessage,
                (value, form) => form.endMode !== 'duration' ||
                    !DURATION_FIELDS.every((item) => isNonNegativeInteger(form[item])) ||
                    !!toTimeSetEventDuration({
                        days: form.durationDays,
                        hours: form.durationHours,
                        minutes: form.durationMinutes,
                        seconds: form.durationSeconds
                    }))
        }
    })
    return validations
}

function getByListMessage (field) {
    const limits = TIME_SET_EVENT_BY_LISTS[field]
    if (!limits) {
        return byDayMessage
    }
    return limits.signed
        ? t('Values must be from {min} to {max} or from -{max} to -{min}', limits)
        : t('Values must be from {min} to {max}', limits)
}

// why a by list does not fit the frequency (RFC 5545)
function getByListConflictMessage (field) {
    switch (getTimeSetEventByListConflict(formData, field)) {
        case 'yearlyOnly':
            return t('Only with a yearly rule')
        case 'notDailyWeeklyMonthly':
            return t('Not with a daily, weekly or monthly rule')
        case 'notWeekly':
            return t('Not with a weekly rule')
        case 'positionMonthlyYearly':
            return t('A number in front only works with a monthly rule, or a yearly one without weeks of the year')
        case 'needsOtherList':
            return t('Only together with another rule field')
        case 'setPosNever':
            return t('Each period has only {count} occurrence, so this keeps none | Each period has only {count} occurrences, so this keeps none',
                getTimeSetEventSetPosEffect(formData).total)
        default:
            return ''
    }
}

// the by lists are only sent with a freq, so only check them then
function byListValidations () {
    const validations = {
        byday: {
            byDay: helpers.withMessage(byDayMessage,
                (value, form) => !form.freq || isValidTimeSetEventByDay(value)),
            fitsRule: helpers.withMessage(() => getByListConflictMessage('byday'),
                (value, form) => !getTimeSetEventByListConflict(form, 'byday'))
        }
    }
    Object.entries(TIME_SET_EVENT_BY_LISTS).forEach(([field, limits]) => {
        validations[field] = {
            byList: helpers.withMessage(getByListMessage(field),
                (value, form) => !form.freq || isValidTimeSetEventByList(value, limits)),
            fitsRule: helpers.withMessage(() => getByListConflictMessage(field),
                (value, form) => !getTimeSetEventByListConflict(form, field))
        }
    })
    return validations
}

const {
    formData,
    hasUnsavedData,
    hasInvalidData,
    hasFieldError,
    getFieldError,
    reset,
    submit,
    v$
} = useBaseForm({
    initialData,
    validations: () => ({
        startDate: {
            required: helpers.withMessage(requiredMessage, (value) => !isEmpty(value)),
            date: helpers.withMessage(dateMessage, (value) => isEmpty(value) || isValidTimeSetEventDate(value))
        },
        startTime: {
            required: helpers.withMessage(requiredMessage, (value) => !isEmpty(value)),
            time: helpers.withMessage(timeMessage, (value) => isEmpty(value) || isValidTimeSetEventTime(value))
        },
        endDate: {
            date: helpers.withMessage(dateMessage,
                (value, form) => form.endMode !== 'end' || !form.multiDay || isValidTimeSetEventDate(value)),
            notBeforeStart: helpers.withMessage(endBeforeStartMessage,
                (value, form) => !form.multiDay || !endBeforeStart(form))
        },
        endTime: {
            time: helpers.withMessage(timeMessage,
                (value, form) => form.endMode !== 'end' || isEmpty(value) || isValidTimeSetEventTime(value)),
            notBeforeStart: helpers.withMessage(endBeforeStartMessage,
                (value, form) => form.multiDay || !endBeforeStart(form))
        },
        ...durationValidations(),
        interval: {
            positiveInteger: helpers.withMessage(positiveIntegerMessage,
                (value, form) => !form.freq || isPositiveInteger(value))
        },
        untilDate: {
            required: helpers.withMessage(requiredMessage,
                (value, form) => !form.freq || form.stopMode !== 'until' || !isEmpty(value)),
            date: helpers.withMessage(dateMessage,
                (value, form) => !form.freq || form.stopMode !== 'until' || isEmpty(value) || isValidTimeSetEventDate(value)),
            notBeforeStart: helpers.withMessage(untilBeforeStartMessage,
                (value, form) => !form.freq || form.stopMode !== 'until' || !isValidTimeSetEventDate(value) ||
                    !isValidTimeSetEventDate(form.startDate) || value >= form.startDate)
        },
        count: {
            required: helpers.withMessage(positiveIntegerMessage,
                (value, form) => !form.freq || form.stopMode !== 'count' || (!isEmpty(value) && isPositiveInteger(value)))
        },
        ...byListValidations()
    }),
    emit,
    messages: errorMessages
})

const hasFreq = computed(() => !!formData.freq)

// A field shows its errors as soon as it changes, not only on save. The dates
// and times are checked against each other, and so are the duration parts:
// a change to one shows the errors of its whole group. Sync, so the $reset of
// a form reset comes after it and clears them.
const FIELDS_CHECKED_TOGETHER = [
    ['startDate', 'startTime', 'endDate', 'endTime', 'untilDate'],
    DURATION_FIELDS
]
watch(() => ({ ...formData }), (data, oldData) => {
    const changed = Object.keys(data).filter((field) => data[field] !== oldData[field])
    const fields = new Set(changed)
    FIELDS_CHECKED_TOGETHER
        .filter((group) => group.some((field) => fields.has(field)))
        .forEach((group) => group.forEach((field) => fields.add(field)))
    fields.forEach((field) => v$.value.formData[field]?.$touch())
}, { flush: 'sync' })

// When section
const showEndDate = computed(() => formData.endMode === 'end' && formData.multiDay)
const windowColumnClass = computed(() => (showEndDate.value ? 'col-md-3 col-sm-6 col-xs-12' : 'col-md-4 col-xs-12'))

function setStartDate (value) {
    const rulePatch = rebaseTimeSetEventRule(formData, formData.startDate, value)
    formData.startDate = value
    if (rulePatch) {
        Object.assign(formData, rulePatch)
    }
}

function isSavedAllDay (data) {
    return !!props.initialFormData && isTimeSetEventAllDay(data)
}

const allDay = ref(isSavedAllDay(initialData.value))

function setAllDay (value) {
    allDay.value = value
    if (value) {
        Object.assign(formData, {
            endMode: 'end',
            startTime: TIME_SET_EVENT_DAY_START,
            endTime: TIME_SET_EVENT_DAY_END
        })
    }
}

// seconds are only offered when they are in use
const showDurationSeconds = ref(!!initialData.value.durationSeconds)

const showDurationDays = computed(() => canTimeSetEventLastDays(formData) ||
    (!isEmpty(formData.durationDays) && Number(formData.durationDays) !== 0))

const durationParts = computed(() => {
    const parts = [
        { field: 'durationHours', label: t('Hours') },
        { field: 'durationMinutes', label: t('Minutes') }
    ]
    if (showDurationDays.value) {
        parts.unshift({ field: 'durationDays', label: t('Days') })
    }
    if (showDurationSeconds.value) {
        parts.push({ field: 'durationSeconds', label: t('Seconds') })
    }
    return parts.map((part) => ({ ...part, max: DURATION_LIMITS[part.field] ?? undefined }))
})

const durationError = computed(() => DURATION_FIELDS.map(getFieldError).find((message) => message) ?? '')

function setMultiDay (value) {
    formData.multiDay = value
    if (value && isEmpty(formData.endDate)) {
        formData.endDate = formData.startDate
    }
}

// switching keeps the same window when it is complete
function toggleEndMode () {
    if (formData.endMode === 'end') {
        const patch = getTimeSetEventDurationPatch(formData)
        if (patch) {
            Object.assign(formData, patch)
            showDurationSeconds.value = showDurationSeconds.value || !!patch.durationSeconds
        }
        formData.endMode = 'duration'
        return
    }
    const patch = getTimeSetEventEndPatch(formData)
    if (patch) {
        Object.assign(formData, patch)
    }
    formData.endMode = 'end'
}

// Repeat section. The dropdown shows the preset that matches the rule, or
// "Custom" when none does. Once "Custom" is picked it stays selected, even
// if the rule then built matches a preset.
const customRule = ref(false)
const showAdvanced = ref(!isTimeSetEventRuleGuided(initialData.value, initialData.value.startDate))

const preset = computed({
    get: () => (customRule.value ? 'custom' : detectTimeSetEventPreset(formData, formData.startDate)),
    set: (value) => {
        if (value === 'custom') {
            customRule.value = true
            if (!formData.freq) {
                Object.assign(formData, getTimeSetEventFreqPatch('weekly', formData.startDate))
            }
            return
        }
        customRule.value = false
        Object.assign(formData, getTimeSetEventPresetPatch(value, formData.startDate))
    }
})

const weekdayNames = computed(() => getTimeSetEventWeekdayNames(t))

const weekdayOptions = computed(() => TIME_SET_EVENT_WEEKDAYS.map((value, index) => ({
    value,
    label: weekdayNames.value[index]
})))

const startInfo = computed(() => getTimeSetEventDateInfo(formData.startDate))

const dayMonthFormat = computed(() => new Intl.DateTimeFormat(locale.value, {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
}))

const startDayMonthText = computed(() => {
    const info = startInfo.value
    return info ? dayMonthFormat.value.format(Date.UTC(2000, info.month - 1, info.day)) : ''
})

function startByDayText (position) {
    return formatTimeSetEventByDay(`${position}${startInfo.value.weekday}`, t)
}

// the picked weekdays once the weekly preset is chosen, else the start weekday
const weeklyDaysText = computed(() => {
    const days = preset.value === 'weekly' ? formData.byday : [startInfo.value?.weekday]
    return days.map((item) => formatTimeSetEventByDay(item, t)).join(', ')
})

function getPresetLabel (value) {
    const info = startInfo.value
    switch (value) {
        case 'none':
            return t('Does not repeat')
        case 'daily':
            return t('Every day')
        case 'weekdays':
            return t('Every working day (Monday to Friday)')
        case 'weekly':
            return t('Every week on {weekday}', { weekday: weeklyDaysText.value })
        case 'monthlyDay':
            return t('Every month on day {day}', { day: info.day })
        case 'monthlyWeekday':
            return t('Every month on the {weekday}', { weekday: startByDayText(info.position) })
        case 'monthlyLastWeekday':
            return t('Every month on the {weekday}', { weekday: startByDayText(-1) })
        case 'yearly':
            return t('Every year on {date}', { date: startDayMonthText.value })
        default:
            return value
    }
}

const presetOptions = computed(() => [
    ...getTimeSetEventPresets(formData.startDate).map((value) => ({ value, label: getPresetLabel(value) })),
    { value: 'custom', label: t('Custom rule') }
])

const unitOptions = computed(() => {
    const plural = Number(formData.interval) > 1
    return [
        { value: 'daily', label: plural ? t('days') : t('day') },
        { value: 'weekly', label: plural ? t('weeks') : t('week') },
        { value: 'monthly', label: plural ? t('months') : t('month') },
        { value: 'yearly', label: plural ? t('years') : t('year') },
        { value: 'hourly', label: plural ? t('hours') : t('hour') },
        { value: 'minutely', label: plural ? t('minutes') : t('minute') },
        { value: 'secondly', label: plural ? t('seconds') : t('second') }
    ]
})

function setFreq (value) {
    Object.assign(formData, getTimeSetEventFreqPatch(value, formData.startDate))
}

function isWeekdaySelected (weekday) {
    return formData.byday.includes(weekday)
}

// the last picked weekday stays: no weekday would mean the start date's one
function isLastWeekday (weekday) {
    return formData.byday.length === 1 && isWeekdaySelected(weekday)
}

// kept in weekday order, so the rule reads Monday to Sunday
function toggleWeekday (weekday) {
    const selected = isWeekdaySelected(weekday)
        ? formData.byday.filter((item) => item !== weekday)
        : [...formData.byday, weekday]
    formData.byday = TIME_SET_EVENT_WEEKDAYS.filter((item) => selected.includes(item))
}

const monthlyMode = computed(() => detectTimeSetEventMonthlyMode(formData, formData.startDate))

function getMonthlyModeLabel (mode) {
    switch (mode) {
        case 'day':
            return t('On day {day}', { day: startInfo.value.day })
        case 'weekday':
            return t('On the {weekday}', { weekday: startByDayText(startInfo.value.position) })
        case 'lastWeekday':
            return t('On the {weekday}', { weekday: startByDayText(-1) })
        case 'lastDay':
            return t('On the last day of the month')
        default:
            return mode
    }
}

const monthlyModeOptions = computed(() => getTimeSetEventMonthlyModes(formData.startDate)
    .map((value) => ({ value, label: getMonthlyModeLabel(value) })))

function setMonthlyMode (mode) {
    Object.assign(formData, getTimeSetEventMonthlyModePatch(mode, formData.startDate))
}

const yearlyDateText = computed(() => (startDayMonthText.value
    ? t('On {date}', { date: startDayMonthText.value })
    : ''))

const stopModeOptions = computed(() => [
    { value: 'never', label: t('Never') },
    { value: 'until', label: t('On a date') },
    { value: 'count', label: t('After a number of times') }
])

// The platform skips a start the rule does not give, so tell when the event
// actually starts; only checked once the rule fields fit together
const hasByListConflict = computed(() => TIME_SET_EVENT_BY_FIELDS
    .some((field) => getTimeSetEventByListConflict(formData, field)))

const hasShownErrors = computed(() => v$.value.$errors.length > 0 || hasByListConflict.value)

const summary = computed(() => {
    if (hasShownErrors.value || !isValidTimeSetEventDate(formData.startDate) || !isValidTimeSetEventTime(formData.startTime)) {
        return ''
    }
    return formatTimeSetEventSummary(toTimeSetEventPayload(formData), t, locale.value)
})

const hasRuleTimes = computed(() => hasTimeSetEventRuleTimes(formData))

const startCheck = computed(() => (hasShownErrors.value
    ? null
    : getTimeSetEventStartCheck(toTimeSetEventPayload(formData))))

const startCheckText = computed(() => {
    switch (startCheck.value?.result) {
        case 'later':
            return t('The start does not fit the rule, so the platform skips it: the event first applies on {date}',
                { date: startCheck.value.start })
        case 'ended':
            return t('Nothing fits the rule before it ends, so the event never applies')
        case 'none':
            return t('Nothing fits the rule in the next {count} years, so the event does not apply in that time',
                { count: TIME_SET_EVENT_START_SEARCH_YEARS })
        default:
            return ''
    }
})

// The summary of the event with a fix applied, without applying it: the user
// sees what "Try to fix it" changes before clicking
function getFixPreview (patch) {
    return patch ? formatTimeSetEventSummary(toTimeSetEventPayload({ ...formData, ...patch }), t, locale.value) : ''
}

const moveStartPatch = computed(() => (startCheck.value?.result === 'later'
    ? getTimeSetEventMoveStartPatch(formData, startCheck.value.start)
    : null))

const moveStartPreview = computed(() => getFixPreview(moveStartPatch.value))

function moveStart () {
    Object.assign(formData, moveStartPatch.value)
    allDay.value = allDay.value && isTimeSetEventAllDay(formData)
}

const isOverlapping = computed(() => isTimeSetEventOverlapping(toTimeSetEventPayload(formData)))

// the likely mix-up of the occurrence end date with the last day of the series
const repeatUntilPatch = computed(() => getTimeSetEventRepeatUntilPatch(formData))

const repeatUntilPreview = computed(() => getFixPreview(repeatUntilPatch.value))

function applyRepeatUntil () {
    Object.assign(formData, repeatUntilPatch.value)
}

function range (min, max) {
    return Array.from({ length: max - min + 1 }, (item, index) => String(min + index))
}

function numberOptions (min, max) {
    return range(min, max).map((value) => ({ value, label: value }))
}

const monthOptions = computed(() => [
    t('January'),
    t('February'),
    t('March'),
    t('April'),
    t('May'),
    t('June'),
    t('July'),
    t('August'),
    t('September'),
    t('October'),
    t('November'),
    t('December')
].map((label, index) => ({ value: String(index + 1), label })))

const typeOrNegativeHint = t('Pick or type a number, negative ones count from the end')

const byListFields = computed(() => [
    {
        field: 'byday',
        label: t('Weekdays'),
        hint: t('With Monthly or Yearly, a number in front picks one of them: 1MO = first Monday, -1FR = last Friday'),
        options: weekdayOptions.value
    },
    { field: 'bymonth', label: t('Months'), options: monthOptions.value },
    { field: 'bymonthday', label: t('Days of the month'), hint: typeOrNegativeHint, options: numberOptions(1, 31) },
    { field: 'byyearday', label: t('Days of the year'), hint: t('Type a number, negative ones count from the end'), options: [] },
    { field: 'byweekno', label: t('Weeks of the year'), hint: typeOrNegativeHint, options: numberOptions(1, 53) },
    { field: 'byhour', label: t('Hours'), options: numberOptions(0, 23) },
    { field: 'byminute', label: t('Minutes'), options: numberOptions(0, 59) },
    { field: 'bysecond', label: t('Seconds'), options: numberOptions(0, 59) },
    {
        field: 'bysetpos',
        label: t('Occurrences in each period'),
        note: setPosNote.value,
        hint: t('Type the positions to keep among the occurrences of each period, negative ones count from the end. E.g. Monthly on Monday to Friday with -1 = the last working day of the month'),
        options: []
    }
])

// kept apart from the errors: keeping every occurrence is harmless
const setPosNote = computed(() => {
    const effect = getTimeSetEventSetPosEffect(formData)
    return effect?.effect === 'all'
        ? t('Each period has {count} occurrence and this keeps it, so it changes nothing | Each period has {count} occurrences and this keeps them all, so it changes nothing',
            effect.total)
        : ''
})

function getByListHint (list) {
    return list.note || list.hint
}

const rejectedByField = ref(null)

function getByListError (field) {
    if (rejectedByField.value === field) {
        return getByListMessage(field)
    }
    return getByListConflictMessage(field) || getFieldError(field)
}

function addByValue (field, text, done) {
    const value = toTimeSetEventByValue(field, text)
    if (value === null) {
        rejectedByField.value = field
        return
    }
    rejectedByField.value = null
    done(value, 'add-unique')
}

// The text typed into each by list and not added yet. Quasar emits blur
// before it clears the input, so the text is still here on blur.
let typedByValues = {}

function onByInput (field, text) {
    typedByValues[field] = text
    // the input is cleared after a refused value too: keep its error until the user types again
    if (text !== '') {
        rejectedByField.value = null
    }
}

// a value typed and then left, without Enter, is added as well
function addTypedByValue (field) {
    const text = typedByValues[field]
    typedByValues[field] = ''
    if (!text?.trim()) {
        return
    }
    const values = addTimeSetEventByValue(formData[field], field, text)
    if (values === null) {
        rejectedByField.value = field
        return
    }
    rejectedByField.value = null
    formData[field] = values
}

function resetForm () {
    reset()
    allDay.value = isSavedAllDay(formData)
    showDurationSeconds.value = !!formData.durationSeconds
    customRule.value = false
    rejectedByField.value = null
    typedByValues = {}
    showAdvanced.value = !isTimeSetEventRuleGuided(formData, formData.startDate)
}
</script>
