<template>
    <aui-base-form
        layout="6"
        dense-list
    >
        <slot
            name="actions"
            :loading="loading"
            :has-unsaved-data="hasUnsavedData"
            :has-invalid-data="hasInvalidData"
            :reset="reset"
            :submit="submit"
        />
        <template
            #col-1
        >
            <aui-base-form-field
                required
            >
                <aui-select-contract
                    v-model="formData.contract_id"
                    dense
                    data-cy="aui-select-contract"
                    :is-sippeering="true"
                    :initial-option="initialContractOptions"
                    :disable="loading"
                    :error="hasFieldError('contract_id')"
                    :error-message="getFieldError('contract_id')"
                >
                    <template
                        #after
                    >
                        <aui-create-button
                            field="contract_id"
                            :to="{ name: 'contractCreatePeering' }"
                            :label="$t('Create Contract')"
                            :form-data="formData"
                        />
                    </template>
                </aui-select-contract>
            </aui-base-form-field>
            <aui-base-form-field>
                <q-input
                    v-model.trim="formData.name"
                    dense
                    clearable
                    class="aui-required"
                    :label="$t('Name')"
                    data-cy="peering-name"
                    :disable="loading"
                    :error="hasFieldError('name')"
                    :error-message="getFieldError('name')"
                    @keyup.enter="submit"
                />
            </aui-base-form-field>
            <aui-base-form-field>
                <q-select
                    v-model="formData.priority"
                    :options="peeringPriorityOptions"
                    :label="$t('Priority')"
                    data-cy="peering-priority"
                    emit-value
                    map-options
                    dense
                    :disable="loading"
                    :error="false"
                />
            </aui-base-form-field>
            <aui-base-form-field>
                <aui-select-time-set
                    v-model="formData.time_set_id"
                    dense
                    :initial-option="initialTimeSetOption"
                    :disable="loading"
                    :error="hasFieldError('time_set_id')"
                    :error-message="getFieldError('time_set_id')"
                >
                    <template
                        #after
                    >
                        <aui-create-button
                            field="time_set_id"
                            :to="{ name: 'timeSetCreation' }"
                            :label="$t('Create Time Set')"
                            :form-data="formData"
                        />
                    </template>
                </aui-select-time-set>
            </aui-base-form-field>
            <aui-base-form-field>
                <q-input
                    v-model.trim="formData.description"
                    dense
                    clearable
                    :label="$t('Description')"
                    data-cy="peering-description"
                    :disable="loading"
                    :error="hasFieldError('description')"
                    :error-message="getFieldError('description')"
                    @keyup.enter="submit"
                />
            </aui-base-form-field>
        </template>
    </aui-base-form>
</template>

<script>
import useValidate from '@vuelidate/core'
import { required } from '@vuelidate/validators'
import AuiBaseFormField from 'components/AuiBaseFormField'
import AuiSelectContract from 'components/AuiSelectContract'
import AuiSelectTimeSet from 'components/AuiSelectTimeSet'
import AuiCreateButton from 'components/buttons/AuiCreateButton'
import AuiBaseForm from 'components/edit-forms/AuiBaseForm'
import { useCreatedEntity } from 'src/composables/useCreatedEntity'
import { contractLabel } from 'src/filters/resource'
import baseFormMixin from 'src/mixins/base-form'
import { mapGetters } from 'vuex'
export default {
    name: 'AuiNewPeering',
    components: {
        AuiBaseFormField,
        AuiCreateButton,
        AuiBaseForm,
        AuiSelectContract,
        AuiSelectTimeSet
    },
    mixins: [baseFormMixin],
    props: {
        contract: {
            type: Object,
            default: null
        },
        timeset: {
            type: Object,
            default: null
        }
    },
    setup () {
        return useCreatedEntity()
    },
    data () {
        return {
            v$: useValidate()
        }
    },
    validations () {
        return {
            formData: {
                contract_id: {
                    required
                },
                name: {
                    required
                }
            }
        }
    },
    computed: {
        ...mapGetters('peering', [
            'peeringPriorityOptions'
        ]),
        initialContractOptions () {
            const contract = this.contract ?? this.createdEntityFor('contract_id')
            if (contract) {
                return {
                    label: contractLabel(contract),
                    value: contract.id
                }
            }
            return null
        },
        initialTimeSetOption () {
            const timeset = this.timeset ?? this.createdEntityFor('time_set_id')
            return timeset
                ? {
                    label: `${timeset.id} - ${timeset.name}`,
                    value: timeset.id
                }
                : null
        },
        getInitialData () {
            return {
                contract_id: this.initialFormData?.contract_id || null,
                name: this.initialFormData?.name || null,
                priority: this.initialFormData?.priority || 1,
                time_set_id: this.initialFormData?.time_set_id || null,
                description: this.initialFormData?.description || null

            }
        }
    }
}
</script>
