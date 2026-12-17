export const BILLING_DEFINITION = {
    PROFILE: 'id',
    SCHEDULE: 'profiles',
    PACKAGE: 'package'
}

const BILLING_FIELDS = [
    'billing_profile_id',
    'billing_profiles',
    'profile_package_id'
]

const DEFINITION_FIELD = {
    [BILLING_DEFINITION.PROFILE]: 'billing_profile_id',
    [BILLING_DEFINITION.SCHEDULE]: 'billing_profiles',
    [BILLING_DEFINITION.PACKAGE]: 'profile_package_id'
}

export function customerBillingDefinition (customer) {
    if (customer?.profile_package_id !== null && customer?.profile_package_id !== undefined) {
        return BILLING_DEFINITION.PACKAGE
    }
    if (customer?.billing_profiles?.length > 0) {
        return BILLING_DEFINITION.SCHEDULE
    }
    return BILLING_DEFINITION.PROFILE
}

/**
 * Customer payload carrying billing_profile_definition and only its billing field.
 * Expects the scheduled billing profiles with stop (not end).
 * On creation, a schedule starts with the open interval of billing_profile_id.
 */
export function buildCustomerBillingPayload (data, { isEdit = false } = {}) {
    const definition = DEFINITION_FIELD[data.billing_profile_definition]
        ? data.billing_profile_definition
        : BILLING_DEFINITION.PROFILE
    const keptField = DEFINITION_FIELD[definition]
    const payload = { ...data, billing_profile_definition: definition }
    BILLING_FIELDS
        .filter((field) => field !== keptField)
        .forEach((field) => delete payload[field])

    if (definition === BILLING_DEFINITION.SCHEDULE) {
        const intervals = (data.billing_profiles ?? []).map((interval) => ({
            profile_id: interval.profile_id,
            network_id: interval.network_id ?? null,
            start: interval.start ?? null,
            stop: interval.stop ?? null
        }))
        if (!isEdit) {
            intervals.unshift({
                profile_id: data.billing_profile_id,
                network_id: null,
                start: null,
                stop: null
            })
        }
        payload.billing_profiles = intervals
    }
    return payload
}

export function normalizeCustomerFields (data) {
    const emptyToNull = (value) => value === '' ? null : value ?? null
    const toNumber = (value) => emptyToNull(value) === null ? null : Number(value)
    return {
        ...data,
        external_id: emptyToNull(data.external_id),
        max_subscribers: toNumber(data.max_subscribers),
        vat_rate: toNumber(data.vat_rate)
    }
}

/**
 * Fields of a stored customer that differ from the edited data.
 * Of the billing fields only the one of the chosen definition counts, and it comes
 * with billing_profile_definition. Without a billing change both are left out, so
 * the API does not touch the billing.
 */
export function customerChanges (data, storedData) {
    const { billing_profile_definition: definition, ...fields } = buildCustomerBillingPayload(data, { isEdit: true })
    const stored = buildCustomerBillingPayload(
        { ...storedData, billing_profile_definition: definition },
        { isEdit: true }
    )
    const changes = Object.fromEntries(
        Object.entries(fields)
            .filter(([field, value]) => JSON.stringify(value) !== JSON.stringify(stored[field]))
    )
    return Object.hasOwn(changes, DEFINITION_FIELD[definition])
        ? { billing_profile_definition: definition, ...changes }
        : changes
}
