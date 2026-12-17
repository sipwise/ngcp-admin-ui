export function prepareBillingProfileFormData (data, isInbound = true) {
    if (!data) {
        return data
    }
    const clonedData = { ...data }
    const profileCollections = [
        'billing_profiles',
        'all_billing_profiles'
    ]
    const sourceKey = isInbound ? 'stop' : 'end'
    const targetKey = isInbound ? 'end' : 'stop'
    profileCollections.forEach((collection) => {
        if (Array.isArray(clonedData[collection])) {
            clonedData[collection] = clonedData[collection].map((profile) => {
                const profileCopy = { ...profile }
                if (sourceKey in profileCopy) {
                    profileCopy[targetKey] = profileCopy[sourceKey] || null
                    delete profileCopy[sourceKey]
                } else if (!(targetKey in profileCopy)) {
                    profileCopy[targetKey] = null
                }
                return profileCopy
            })
        }
    })
    return clonedData
}

export const BILLING_PROFILE_STATE = {
    SCHEDULED: 'scheduled',
    CURRENT: 'current',
    INACTIVE: 'inactive'
}

export const BILLING_PROFILE_STATE_ICON = {
    [BILLING_PROFILE_STATE.SCHEDULED]: 'date_range',
    [BILLING_PROFILE_STATE.CURRENT]: 'fas fa-hand-holding-usd',
    [BILLING_PROFILE_STATE.INACTIVE]: 'remove'
}

/**
 * Tells for each row of the customer's billing history (all_billing_profiles) whether it is
 * scheduled, current or inactive. Returns the states in the same order as the rows.
 *
 * - scheduled: the row is also in billing_profiles, which has only future rows.
 * - current: the row uses the active profile (billing_profile_id). If several rows do, it is the
 *   one that started last. Rows that started at the same time for other billing networks are
 *   current too, one per network.
 * - inactive: all other rows.
 */
export function customerBillingProfileStates (customer, now = new Date()) {
    const entries = customer?.all_billing_profiles ?? []
    const scheduledStarts = new Set((customer?.billing_profiles ?? []).map(({ start }) => start))
    const startOf = (entry) => entry.start ?? ''
    const isScheduled = (entry) => !!entry.start && scheduledStarts.has(entry.start)
    const isRunning = (entry) => !entry.stop || new Date(entry.stop.replace(' ', 'T')) > now
    const latest = (candidates) => candidates.reduce(
        (found, entry) => (!found || startOf(entry) >= startOf(found) ? entry : found),
        null
    )

    const candidates = entries.filter((entry) => !isScheduled(entry) && entry.profile_id === customer.billing_profile_id)
    // the times are in the time zone of the platform: near the end of an entry the browser may see it as ended
    const current = latest(candidates.filter(isRunning)) ?? latest(candidates)

    const networkOf = (entry) => entry.network_id ?? null
    const startedWithCurrent = current
        ? entries.filter((entry) => startOf(entry) === startOf(current) && isRunning(entry))
        : []
    const isLastOfNetwork = (entry) => networkOf(entry) !== networkOf(current) &&
        startedWithCurrent.findLast((other) => networkOf(other) === networkOf(entry)) === entry

    return entries.map((entry) => {
        if (isScheduled(entry)) {
            return BILLING_PROFILE_STATE.SCHEDULED
        }
        const isCurrent = entry === current || (!!current && isLastOfNetwork(entry))
        return isCurrent ? BILLING_PROFILE_STATE.CURRENT : BILLING_PROFILE_STATE.INACTIVE
    })
}

/**
 * Returns the start date to show for a row of the billing history, or null if the row has no
 * real start date, i.e. it has applied from the beginning.
 *
 * For such a row the API returns 1970-01-01 (the Unix epoch) as effective_start_time. In time
 * zones west of UTC this becomes 1969-12-31, so both years are treated as "no start date".
 */
export function billingProfileStart (entry) {
    const start = entry.start || entry.effective_start_time
    return !start || /^(1969|1970)-/.test(start) ? null : start
}
