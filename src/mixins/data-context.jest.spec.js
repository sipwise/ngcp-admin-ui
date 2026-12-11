/**
 * @jest-environment jsdom
 */
import { flushPromises, mount } from '@vue/test-utils'
import { createTestStore } from 'src/composables/composableTestHelpers'
import dataContext from 'src/mixins/data-context'
import { h, ref } from 'vue'

function mountWithDataContext (resourceId) {
    const store = createTestStore()
    const TestComponent = {
        mixins: [dataContext],
        computed: {
            dataContextResource () {
                return 'speeddials'
            },
            dataContextResourceId () {
                return resourceId.value
            }
        },
        render: () => h('div')
    }
    const wrapper = mount(TestComponent, {
        global: {
            plugins: [store],
            mocks: {
                // what mapWaitingActions uses from vue-wait
                __$waitInstance: { start: jest.fn(), end: jest.fn() }
            }
        }
    })
    return { store, wrapper }
}

describe('data-context mixin', () => {
    it('loads the data context on mount', async () => {
        const { store } = mountWithDataContext(ref('5'))
        await flushPromises()

        expect(store.state.page['speeddials/5?']).toEqual({ id: '5' })
    })

    it('removes the data context from the page store on unmount', async () => {
        const { store, wrapper } = mountWithDataContext(ref('5'))
        await flushPromises()

        wrapper.unmount()

        expect(store.state.page).not.toHaveProperty('speeddials/5?')
    })

    it('removes the loaded data context even if the route params changed before unmount', async () => {
        // on navigation the route changes first and the page unmounts afterwards
        const resourceId = ref('5')
        const { store, wrapper } = mountWithDataContext(resourceId)
        await flushPromises()

        resourceId.value = undefined
        wrapper.unmount()

        expect(store.state.page).not.toHaveProperty('speeddials/5?')
    })
})
