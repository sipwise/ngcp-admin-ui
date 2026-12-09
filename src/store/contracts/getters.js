import { i18n } from 'boot/i18n'
import { contactLabel, contractLabel } from 'src/filters/resource'

const EMPTY_OPTIONS_LIST = [{
    get label () {
        return i18n.global.t('No data available')
    },
    disable: true
}]

export function filteredContractOptions (state) {
    return state.filteredContracts.map((contract) => ({
        label: contractLabel(contract),
        value: contract.id
    }))
}

export function filteredSystemContactsAsOptions (state) {
    return state.filteredSystemContacts.map((contact) => {
        return {
            label: contactLabel(contact),
            value: contact.id
        }
    })
}

export function customerContactsAsOptions (state) {
    if (state.customerContacts.length > 0) {
        return state.customerContacts.map((contact) => {
            return {
                label: contactLabel(contact),
                value: contact.id
            }
        })
    }
    return EMPTY_OPTIONS_LIST
}
