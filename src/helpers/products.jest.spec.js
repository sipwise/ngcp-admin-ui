jest.mock('boot/i18n', () => ({ i18n: { global: { t: (key) => key } } }))

import {
    getProductLabel,
    getProductOptions
} from 'src/helpers/products'

describe('getProductLabel', () => {
    it.each([
        ['sipaccount', 'Basic SIP Account'],
        ['pbxaccount', 'Cloud PBX Account'],
        ['sippeering', 'SIP Peering'],
        ['pstnpeering', 'PSTN Peering'],
        ['reseller', 'VoIP Reseller']
    ])('product class %s -> %s', (productClass, expected) => {
        expect(getProductLabel(productClass)).toBe(expected)
    })

    it('falls back to the product class when it is unknown', () => {
        expect(getProductLabel('hardware')).toBe('hardware')
    })
})

describe('getProductOptions', () => {
    it('builds options in the given order', () => {
        expect(getProductOptions(['sippeering', 'reseller'])).toEqual([
            { value: 'sippeering', label: 'SIP Peering' },
            { value: 'reseller', label: 'VoIP Reseller' }
        ])
    })
})
