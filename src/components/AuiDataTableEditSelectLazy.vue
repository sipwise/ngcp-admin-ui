<template>
    <span
        :class="$attrs.disable ? 'cursor-not-allowed' : 'cursor-pointer'"
    >
        <template
            v-if="value === '' || value === undefined || value === null"
        >
            <q-btn
                icon="add"
                dense
                flat
                size="sm"
                :disable="$attrs.disable"
            />
        </template>
        <aui-data-table-highlighted-text
            :highlighted="highlighted"
            :highlighted-text="value"
            :search-term="searchTerm"
        />
        <q-popup-edit
            v-if="!$attrs.disable"
            v-slot="scope"
            v-model="internalValue"
            buttons
            :label-set="$t('Save')"
            @before-show="popupBeforeShowEvent"
            @save="$emit('save', {
                column: column,
                row: row,
                value: internalValue
            })"
            @cancel="internalValue = value"
        >
            <aui-select-lazy
                v-model="scope.value"
                clearable
                dense
                :icon="column.componentIcon"
                :label="column.label"
                data-cy="aui-data-table-edit-select-lazy--popup"
                :store-getter="column.componentOptionsGetter"
                :store-action="column.componentOptionsAction"
                :disable="$attrs.disable"
                @update:model-value="internalValue = scope.value"
                @keyup.enter="scope.set"
            />
        </q-popup-edit>
    </span>
</template>

<script>
import AuiDataTableHighlightedText from 'components/data-table/AuiDataTableHighlightedText'
import AuiSelectLazy from 'components/input/AuiSelectLazy'
export default {
    name: 'AuiDataTableEditSelectLazy',
    components: {
        AuiDataTableHighlightedText,
        AuiSelectLazy
    },
    props: {
        column: {
            type: Object,
            required: true
        },
        row: {
            type: Object,
            required: true
        },
        value: {
            type: [String, Number],
            default: undefined
        },
        highlighted: {
            type: Boolean,
            default: false
        },
        searchTerm: {
            type: String,
            default: undefined
        }
    },
    emits: ['save'],
    data () {
        return {
            internalValue: this.value
        }
    },
    methods: {
        popupBeforeShowEvent () {
            this.internalValue = this.value
        }
    }
}
</script>
