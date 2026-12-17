const PROFILE_FIELDS = [
    'initial_profiles',
    'underrun_profiles',
    'topup_profiles'
]

export function withoutPackageProfiles (formData) {
    return {
        ...formData,
        ...Object.fromEntries(PROFILE_FIELDS.map((field) => [
            field,
            (formData[field] ?? []).map((row) => ({ ...row, profile_id: null, network_id: null }))
        ]))
    }
}

export function hasPackageProfiles (formData) {
    return PROFILE_FIELDS
        .flatMap((field) => formData[field] ?? [])
        .some(({ profile_id: profileId, network_id: networkId }) => !!profileId || !!networkId)
}
