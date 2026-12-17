export function withoutResellerData (formData) {
    return {
        ...formData,
        subscriber_email_template_id: null,
        passreset_email_template_id: null,
        invoice_email_template_id: null,
        invoice_template_id: null,
        billing_profile_id: null,
        billing_profiles: (formData.billing_profiles ?? []).map((interval) => ({
            ...interval,
            profile_id: null,
            network_id: null
        })),
        profile_package_id: null
    }
}

export function hasResellerData (formData) {
    const values = [
        formData.subscriber_email_template_id,
        formData.passreset_email_template_id,
        formData.invoice_email_template_id,
        formData.invoice_template_id,
        formData.billing_profile_id,
        formData.profile_package_id,
        ...(formData.billing_profiles ?? []).flatMap(({ profile_id: profileId, network_id: networkId }) => [profileId, networkId])
    ]
    return values.some((value) => value !== null && value !== undefined)
}

export function isOfOtherReseller (entity, resellerId) {
    return !!entity?.reseller_id && !!resellerId && entity.reseller_id !== resellerId
}
