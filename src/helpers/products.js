import { i18n } from 'boot/i18n'

export function getProductLabel (productClass) {
    switch (productClass) {
        case 'sipaccount':
            return i18n.global.t('Basic SIP Account')
        case 'pbxaccount':
            return i18n.global.t('Cloud PBX Account')
        case 'sippeering':
            return i18n.global.t('SIP Peering')
        case 'pstnpeering':
            return i18n.global.t('PSTN Peering')
        case 'reseller':
            return i18n.global.t('VoIP Reseller')
        default:
            return productClass
    }
}

export function getProductOptions (productClasses) {
    return productClasses.map((value) => ({ value, label: getProductLabel(value) }))
}
