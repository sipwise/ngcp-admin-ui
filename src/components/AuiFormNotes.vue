<template>
    <div>
        <div
            v-for="note in notes"
            :key="note.text"
            class="row no-wrap items-start text-caption text-grey-8 q-px-sm q-pb-xs"
            :data-cy="note.dataCy"
        >
            <q-icon
                name="info"
                color="primary"
                size="xs"
                class="q-mr-sm"
            />
            <span>{{ note.text }}</span>
        </div>
    </div>
</template>

<script setup>
defineOptions({
    name: 'AuiFormNotes'
})

defineProps({
    notes: {
        type: Array,
        default: () => []
    }
})
</script>
