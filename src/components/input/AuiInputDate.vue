<template>
    <q-input
        v-model="model"
        mask="####-##-##"
        placeholder="YYYY-MM-DD"
        v-bind="$attrs"
    >
        <template
            #append
        >
            <q-btn
                icon="event"
                color="primary"
                flat
                dense
                round
                :disable="$attrs.disable"
            >
                <q-popup-proxy
                    cover
                >
                    <q-date
                        v-model="model"
                        mask="YYYY-MM-DD"
                        first-day-of-week="1"
                        today-btn
                        minimal
                    >
                        <div
                            class="row items-center justify-end"
                        >
                            <q-btn
                                v-close-popup
                                flat
                                color="primary"
                                :label="$t('Close')"
                            />
                        </div>
                    </q-date>
                </q-popup-proxy>
            </q-btn>
        </template>
    </q-input>
</template>

<script setup>
// A date typed or picked as 'YYYY-MM-DD', without time and time zone
defineOptions({ name: 'AuiInputDate', inheritAttrs: false })

const model = defineModel({ type: String, default: null })
</script>
