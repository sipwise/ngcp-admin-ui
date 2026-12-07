<template>
    <q-input
        v-model="model"
        mask="fulltime"
        placeholder="HH:MM:SS"
        v-bind="$attrs"
    >
        <template
            #append
        >
            <q-btn
                icon="schedule"
                color="primary"
                flat
                dense
                round
                :disable="$attrs.disable"
            >
                <q-popup-proxy
                    cover
                >
                    <q-time
                        v-model="model"
                        mask="HH:mm:ss"
                        format24h
                        with-seconds
                        now-btn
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
                    </q-time>
                </q-popup-proxy>
            </q-btn>
        </template>
    </q-input>
</template>

<script setup>
// A time of day typed or picked as 'HH:mm:ss'
defineOptions({ name: 'AuiInputTime', inheritAttrs: false })

const model = defineModel({ type: String, default: null })
</script>
