import { i18n } from 'boot/i18n'
import { contactLabel } from 'src/filters/resource'

const EMPTY_OPTIONS_LIST = [{
    get label () {
        return i18n.global.t('No data available')
    },
    disable: true
}]

export function filteredContractOptions (state) {
    const contracts = []
    state.filteredContracts.forEach((contract) => {
        contracts.push({
            label: `${contract.id} - ${contract.contact_id_expand?.email}`,
            value: contract.id
        })
    })
    return contracts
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
