<template>
    <aui-base-form>
        <slot
            name="actions"
            :loading="loading"
            :has-unsaved-data="hasUnsavedData"
            :has-invalid-data="hasInvalidData"
            :reset="reset"
            :submit="submit"
        />
        <div
            class="row"
        >
            <div
                class="col-md-5 col-sm-12"
            >
                <q-list
                    dense
                >
                    <q-item-label
                        header
                        class="text-uppercase"
                    >
                        <q-icon
                            name="fas fa-file-alt"
                            size="sm"
                            class="q-mr-sm"
                        />
                        {{ $t('Details') }}
                    </q-item-label>
                    <aui-base-form-field
                        required
                        class="q-mb-md"
                    >
                        <q-btn-toggle
                            v-model="formData.type"
                            :options="productOptions"
                            style="border: 1px solid var(--q-primary)"
                            data-cy="customer-product"
                            no-wrap
                            no-caps
                            spread
                            unelevated
                            toggle-color="primary"
                            :readonly="productOptions.length === 1 || hasEntityData"
                            :disable="loading || hasEntityData"
                        />
                    </aui-base-form-field>
                    <aui-base-form-field
                        required
                    >
                        <aui-select-contact
                            v-model="formData.contact_id"
                            :initial-option="contactInitialOption"
                            :reseller-id="contactFilterResellerId"
                            type="customer"
                            data-cy="aui-select-contact"
                            :disable="loading"
                            :error="v$.formData?.contact_id?.$errors?.length > 0"
                            :error-message="$errMsg(v$.formData?.contact_id?.$errors)"
                            dense
                            clearable
                            @input-data="selectContact($event)"
                        >
                            <template
                                #after
                            >
                                <aui-create-button
                                    field="contact_id"
                                    :to="{ name: 'contactCreateCustomer' }"
                                    :label="$t('Create Contact')"
                                    data-cy="aui-create-contact"
                                    :form-data="creationFormData"
                                />
                            </template>
                        </aui-select-contact>
                    </aui-base-form-field>
                    <aui-base-form-field>
                        <q-input
                            v-model.trim="formData.max_subscribers"
                            type="number"
                            clearable
                            dense
                            :label="$t('Max Subscribers')"
                            data-cy="customer-max-subscribers"
                            :disable="loading"
                            :error="false"
                            @keyup.enter="submit"
                        >
                            <q-tooltip>
                                {{ $t('Optionally set the maximum number of subscribers for this contract. Leave empty for unlimited.') }}
                            </q-tooltip>
                        </q-input>
                    </aui-base-form-field>
                    <aui-base-form-field
                        required
                    >
                        <q-select
                            v-model="formData.status"
                            :options="customerStatusOptions"
                            :label="$t('Status')"
                            data-cy="customer-status"
                            emit-value
                            map-options
                            dense
                            :disable="loading"
                            :error="v$.formData?.status?.$errors?.length > 0"
                            :error-message="$errMsg(v$.formData?.status?.$errors)"
                        />
                    </aui-base-form-field>
                    <aui-base-form-field>
                        <q-input
                            v-model.trim="formData.external_id"
                            clearable
                            dense
                            :label="$t('External #')"
                            data-cy="customer-external-id"
                            :disable="loading"
                            :error="false"
                            @keyup.enter="submit"
                        >
                            <q-tooltip>
                                {{ $t('A non-unique external ID e.g., provided by a 3rd party provisioning') }}
                            </q-tooltip>
                        </q-input>
                    </aui-base-form-field>
                    <aui-base-form-field>
                        <q-input
                            v-model.trim="formData.vat_rate"
                            dense
                            type="number"
                            :label="$t('VAT Rate')"
                            data-cy="customer-vat-rate"
                            :disable="loading"
                            :error="v$.formData?.vat_rate?.$errors?.length > 0"
                            :error-message="$errMsg(v$.formData?.vat_rate?.$errors)"
                            @keyup.enter="submit"
                        >
                            <q-tooltip>
                                {{ $t('The VAT rate in percentage (e.g. 20).') }}
                            </q-tooltip>
                        </q-input>
                    </aui-base-form-field>
                    <aui-base-form-field>
                        <q-toggle
                            v-model="formData.add_vat"
                            style="padding-bottom: 20px"
                            dense
                            :label="$t('Charge VAT')"
                            data-cy="customer-charge-vat"
                            :disable="loading"
                            :error="false"
                        >
                            <q-tooltip>
                                {{ $t('Whether to charge VAT in invoices.') }}
                            </q-tooltip>
                        </q-toggle>
                    </aui-base-form-field>
                </q-list>
                <q-list
                    dense
                >
                    <q-item-label
                        header
                        class="text-uppercase"
                    >
                        <q-icon
                            name="fas fa-file-code"
                            size="sm"
                            class="q-mr-sm"
                        />
                        {{ $t('Templates') }}
                    </q-item-label>
                    <aui-base-form-field>
                        <aui-select-lazy
                            v-model="formData.subscriber_email_template_id"
                            :initial-option="subscriberEmailTemplateInitialOption"
                            :label="$t('Subscriber Creation Email Template')"
                            data-cy="aui-select-subscriberCreationEmailTemplate"
                            store-generator-name="selectLazy/emailTemplatesList"
                            :store-action-params="{ resellerId: customerResellerId }"
                            :load-initially="false"
                            :disable="loading || isContactNeededFirst"
                            :error="hasFieldError('subscriber_email_template_id')"
                            :error-message="getFieldError('subscriber_email_template_id')"
                            dense
                            clearable
                        >
                            <template
                                #after
                            >
                                <aui-create-button
                                    field="subscriber_email_template_id"
                                    :disable="isContactNeededFirst"
                                    :to="{ name: 'emailTemplateCreation' }"
                                    :label="$t('Create Template')"
                                    data-cy="aui-create-subscriberCreationEmailTemplate"
                                    :form-data="creationFormData"
                                />
                            </template>
                        </aui-select-lazy>
                    </aui-base-form-field>
                    <aui-base-form-field>
                        <aui-select-lazy
                            v-model="formData.passreset_email_template_id"
                            :initial-option="passwordResetEmailTemplateInitialOption"
                            :label="$t('Password Reset Email Template')"
                            data-cy="aui-select-passwordResetEmailTemplate"
                            store-generator-name="selectLazy/emailTemplatesList"
                            :store-action-params="{ resellerId: customerResellerId }"
                            :load-initially="false"
                            :disable="loading || isContactNeededFirst"
                            :error="hasFieldError('passreset_email_template_id')"
                            :error-message="getFieldError('passreset_email_template_id')"
                            dense
                            clearable
                        >
                            <template
                                #after
                            >
                                <aui-create-button
                                    field="passreset_email_template_id"
                                    :disable="isContactNeededFirst"
                                    :to="{ name: 'emailTemplateCreation' }"
                                    :label="$t('Create Template')"
                                    data-cy="aui-create-passwordResetEmailTemplate"
                                    :form-data="creationFormData"
                                />
                            </template>
                        </aui-select-lazy>
                    </aui-base-form-field>
                    <aui-base-form-field>
                        <aui-select-lazy
                            v-model="formData.invoice_email_template_id"
                            :initial-option="invoiceEmailTemplateInitialOption"
                            :label="$t('Invoice Email Template')"
                            data-cy="aui-select-invoiceEmailTemplate"
                            store-generator-name="selectLazy/emailTemplatesList"
                            :store-action-params="{ resellerId: customerResellerId }"
                            :load-initially="false"
                            :disable="loading || isContactNeededFirst"
                            :error="hasFieldError('invoice_email_template_id')"
                            :error-message="getFieldError('invoice_email_template_id')"
                            dense
                            clearable
                        >
                            <template
                                #after
                            >
                                <aui-create-button
                                    field="invoice_email_template_id"
                                    :disable="isContactNeededFirst"
                                    :to="{ name: 'emailTemplateCreation' }"
                                    :label="$t('Create Template')"
                                    data-cy="aui-create-invoiceEmailTemplate"
                                    :form-data="creationFormData"
                                />
                            </template>
                        </aui-select-lazy>
                    </aui-base-form-field>
                    <aui-base-form-field>
                        <aui-select-lazy
                            v-model="formData.invoice_template_id"
                            :initial-option="invoiceTemplateInitialOption"
                            :label="$t('Invoice Template')"
                            data-cy="aui-select-invoiceTemplate"
                            store-generator-name="selectLazy/invoiceTemplatesList"
                            :store-action-params="{ resellerId: customerResellerId }"
                            :load-initially="false"
                            :disable="loading || isContactNeededFirst"
                            :error="hasFieldError('invoice_template_id')"
                            :error-message="getFieldError('invoice_template_id')"
                            dense
                            clearable
                        >
                            <template
                                #after
                            >
                                <aui-create-button
                                    field="invoice_template_id"
                                    :disable="isContactNeededFirst"
                                    :to="{ name: 'invoiceTemplateCreation' }"
                                    :label="$t('Create Template')"
                                    data-cy="aui-create-invoiceTemplate"
                                    :form-data="creationFormData"
                                />
                            </template>
                        </aui-select-lazy>
                    </aui-base-form-field>
                </q-list>
            </div>
            <div
                class="col-md-7 col-sm-12"
            >
                <q-list
                    dense
                >
                    <q-item-label
                        header
                        class="text-uppercase"
                    >
                        <q-icon
                            name="fas fa-hand-holding-usd"
                            size="sm"
                            class="q-mr-sm"
                        />
                        {{ $t('Billing') }}
                    </q-item-label>
                    <aui-base-form-field
                        v-if="storedBillingSummary.length > 0"
                    >
                        <div
                            class="row rounded-borders bg-grey-2 q-px-xs q-py-sm q-mb-sm"
                            data-cy="customer-billing-summary"
                        >
                            <div
                                v-for="item in storedBillingSummary"
                                :key="item.dataCy"
                                class="col-12 col-sm-6 q-px-sm"
                                :data-cy="item.dataCy"
                            >
                                <div class="text-caption text-grey-8">
                                    {{ item.label }}
                                </div>
                                <div class="ellipsis">
                                    {{ item.value }}
                                    <q-tooltip>{{ item.value }}</q-tooltip>
                                </div>
                            </div>
                        </div>
                    </aui-base-form-field>
                    <aui-base-form-field
                        required
                    >
                        <q-btn-toggle
                            v-model="formData.billing_profile_definition"
                            :options="billingDefinitionOptions"
                            style="border: 1px solid var(--q-primary)"
                            data-cy="customer-billing-definition"
                            no-wrap
                            no-caps
                            spread
                            unelevated
                            toggle-color="primary"
                            :disable="loading"
                        />
                    </aui-base-form-field>
                    <aui-base-form-field
                        v-show="hasBillingProfileField"
                        required
                    >
                        <aui-select-lazy
                            v-model="formData.billing_profile_id"
                            :initial-option="billingProfileInitialOption"
                            :label="billingProfileFieldLabel"
                            data-cy="aui-select-billing-profile"
                            store-generator-name="selectLazy/billingProfilesList"
                            :store-action-params="{ resellerId: customerResellerId }"
                            :load-initially="false"
                            :disable="loading || isContactNeededFirst"
                            hide-bottom-space
                            label-color="primary"
                            filled
                            dense
                            :error="v$.formData?.billing_profile_id?.$errors?.length > 0"
                            :error-message="$errMsg(v$.formData?.billing_profile_id?.$errors)"
                        >
                            <template
                                #after
                            >
                                <aui-create-button
                                    field="billing_profile_id"
                                    :disable="isContactNeededFirst"
                                    :to="{ name: 'billingProfileCreation' }"
                                    :label="$t('Create Billing Profile')"
                                    data-cy="aui-create-billing-profile"
                                    :form-data="creationFormData"
                                />
                            </template>
                        </aui-select-lazy>
                    </aui-base-form-field>
                    <aui-base-form-field
                        v-show="isPackageDefinition"
                        :required="!hasStoredPackage"
                    >
                        <aui-select-lazy
                            v-model="formData.profile_package_id"
                            :initial-option="profilePackageInitialOption"
                            :label="$t('Profile Package')"
                            data-cy="aui-select-profile-package"
                            store-generator-name="selectLazy/profilePackagesList"
                            :store-action-params="{ resellerId: customerResellerId }"
                            :load-initially="false"
                            :disable="loading || isContactNeededFirst"
                            label-color="primary"
                            filled
                            :clearable="hasStoredPackage"
                            hide-bottom-space
                            dense
                            :error="v$.formData?.profile_package_id?.$errors?.length > 0"
                            :error-message="$errMsg(v$.formData?.profile_package_id?.$errors)"
                        >
                            <template
                                #after
                            >
                                <aui-create-button
                                    field="profile_package_id"
                                    :disable="isContactNeededFirst"
                                    :to="{ name: 'billingProfilePackageCreation' }"
                                    :label="$t('Create Profile Package')"
                                    data-cy="aui-create-profile-package"
                                    :form-data="creationFormData"
                                />
                            </template>
                        </aui-select-lazy>
                    </aui-base-form-field>
                    <aui-base-form-field
                        v-if="billingNotes.length > 0"
                    >
                        <aui-form-notes
                            :notes="billingNotes"
                        />
                    </aui-base-form-field>
                </q-list>
                <q-list
                    v-show="isScheduleDefinition"
                    dense
                >
                    <q-item
                        v-for="(scheduledProfile, index) in formData.billing_profiles"
                        :key="index"
                    >
                        <q-item-section>
                            <div
                                class="row q-col-gutter-x-sm"
                            >
                                <div
                                    class="col-6"
                                >
                                    <aui-select-lazy
                                        v-model="scheduledProfile.profile_id"
                                        class="aui-required"
                                        :label="$t('Billing Profile')"
                                        store-generator-name="selectLazy/billingProfilesList"
                                        :store-action-params="{ resellerId: customerResellerId }"
                                        :initial-option="scheduledProfileInitialOption(scheduledProfile.profile_id)"
                                        :error="v$.$error && v$.formData?.billing_profiles?.$each?.$response?.$errors?.[index]?.profile_id?.length > 0"
                                        :error-message="$errMsg(v$.formData?.billing_profiles?.$each?.$response?.$errors?.[index]?.profile_id)"
                                        :load-initially="false"
                                        :disable="loading || isContactNeededFirst"
                                        dense
                                    />
                                </div>
                                <div
                                    class="col-6"
                                >
                                    <aui-select-lazy
                                        v-model="scheduledProfile.network_id"
                                        :label="$t('Billing Network')"
                                        stack-label
                                        :placeholder="scheduledProfile.network_id ? undefined : $t('All networks')"
                                        store-generator-name="selectLazy/billingNetworksList"
                                        :store-action-params="{ resellerId: customerResellerId }"
                                        :initial-option="scheduledNetworkInitialOption(scheduledProfile.network_id)"
                                        :load-initially="false"
                                        :disable="loading || isContactNeededFirst"
                                        clearable
                                        dense
                                    />
                                </div>
                                <div
                                    class="col-12"
                                >
                                    <aui-input-date-time-period
                                        :value="{
                                            start: scheduledProfile.start,
                                            end: scheduledProfile.end
                                        }"
                                        :label-start="$t('Start date')"
                                        :label-end="$t('End date')"
                                        :placeholder-end="$t('No end date')"
                                        stack-label
                                        dense
                                        column-gutter-size="sm"
                                        :disable="loading"
                                        :error-start="v$.$error && v$.formData?.billing_profiles?.$each?.$response?.$errors?.[index]?.start?.length > 0"
                                        :error-message-start="$errMsg(v$.formData?.billing_profiles?.$each?.$response?.$errors?.[index]?.start)"
                                        @input="setScheduledProfilePeriod(index, $event)"
                                    />
                                </div>
                            </div>
                        </q-item-section>
                        <q-item-section
                            side
                        >
                            <q-btn
                                color="grey-7"
                                flat
                                round
                                dense
                                icon="delete"
                                :aria-label="$t('Delete')"
                                :disable="loading"
                                @click="deleteScheduledProfile(index)"
                            />
                        </q-item-section>
                    </q-item>
                    <q-item>
                        <q-item-section
                            class="aui-list-item-section-button"
                            side
                        >
                            <q-btn
                                :label="$t('Schedule Billing Profile')"
                                data-cy="customer-scheduled-billingprofile"
                                color="primary"
                                icon="add"
                                size="sm"
                                unelevated
                                outline
                                :disable="loading"
                                @click="addScheduledProfile"
                            />
                        </q-item-section>
                    </q-item>
                </q-list>
                <q-list
                    v-if="billingHistoryItems.length > 0"
                    separator
                >
                    <q-item-label
                        header
                        class="text-uppercase"
                    >
                        <q-icon
                            name="history"
                            size="sm"
                            class="q-mr-sm"
                        />
                        {{ $t('Billing Profile History') }}
                    </q-item-label>
                    <q-item
                        v-for="(billingProfileItem, index) in billingHistoryItems"
                        :key="index"
                        :active="billingProfileItem.isCurrent"
                        :disable="loading"
                    >
                        <q-item-section
                            avatar
                        >
                            <q-icon
                                :name="billingProfileItem.icon"
                            />
                        </q-item-section>
                        <q-item-section>
                            <q-item-label>
                                {{ billingProfileItem.profile.label }}
                            </q-item-label>
                            <q-item-label
                                class="text-weight-light"
                            >
                                {{ billingProfileItem.network.label }}
                            </q-item-label>
                            <q-item-label
                                class="text-weight-light"
                            >
                                {{ billingProfileItem.start || $t('No start date') }} - {{ billingProfileItem.end || $t('No end date') }}
                            </q-item-label>
                        </q-item-section>
                    </q-item>
                </q-list>
            </div>
        </div>
    </aui-base-form>
</template>

<script>
import useValidate from '@vuelidate/core'
import {
    between, helpers, numeric,
    required
} from '@vuelidate/validators'
import AuiBaseFormField from 'components/AuiBaseFormField'
import AuiFormNotes from 'components/AuiFormNotes'
import AuiSelectContact from 'components/AuiSelectContact'
import AuiCreateButton from 'components/buttons/AuiCreateButton'
import AuiBaseForm from 'components/edit-forms/AuiBaseForm'
import AuiInputDateTimePeriod from 'components/input/AuiInputDateTimePeriod'
import AuiSelectLazy from 'components/input/AuiSelectLazy'
import { useCreatedEntity } from 'src/composables/useCreatedEntity'
import {
    billingNetworkLabel,
    billingProfileLabel,
    contactLabel,
    emailTemplateLabel,
    profilePackageLabel
} from 'src/filters/resource'
import {
    BILLING_PROFILE_STATE,
    BILLING_PROFILE_STATE_ICON,
    billingProfileStart,
    customerBillingProfileStates,
    prepareBillingProfileFormData
} from 'src/helpers/billing-profile'
import {
    BILLING_DEFINITION,
    buildCustomerBillingPayload,
    customerBillingDefinition,
    customerChanges,
    normalizeCustomerFields
} from 'src/helpers/customer-billing'
import { hasResellerData, isOfOtherReseller, withoutResellerData } from 'src/helpers/customer-reseller'
import { showGlobalWarningMessage } from 'src/helpers/ui'
import baseFormMixin from 'src/mixins/base-form'
import { mapGetters } from 'vuex'

// fields whose "Create ..." button can return an entity of another reseller than the contact
const RESELLER_FIELDS = [
    'subscriber_email_template_id',
    'passreset_email_template_id',
    'invoice_email_template_id',
    'invoice_template_id',
    'billing_profile_id',
    'profile_package_id'
]

function toOption (entity, labelFn) {
    return entity ? { label: labelFn(entity), value: entity.id } : null
}

export default {
    name: 'AuiNewCustomer',
    components: {
        AuiSelectContact,
        AuiBaseFormField,
        AuiCreateButton,
        AuiBaseForm,
        AuiFormNotes,
        AuiInputDateTimePeriod,
        AuiSelectLazy
    },
    mixins: [baseFormMixin],
    props: {
        initialContact: {
            type: Object,
            default: null
        },
        subscriberEmailTemplate: {
            type: Object,
            default: null
        },
        passwordResetEmailTemplate: {
            type: Object,
            default: null
        },
        invoiceEmailTemplate: {
            type: Object,
            default: null
        },
        invoiceTemplate: {
            type: Object,
            default: null
        },
        billingProfile: {
            type: Object,
            default: null
        },
        billingProfiles: {
            type: Array,
            default: null
        },
        allBillingProfiles: {
            type: Array,
            default: null
        },
        profilePackage: {
            type: Object,
            default: null
        },
        resellerId: {
            type: Number,
            default: null
        }
    },
    setup () {
        return useCreatedEntity()
    },
    data () {
        return {
            v$: useValidate(),
            contact: null,
            // reseller of the contact: the lists offer only its billing and templates
            customerResellerId: null
        }
    },
    validations () {
        const contactReseller = (field) => () => !this.isCreatedEntityOfOtherReseller(field)
        const formData = {
            type: {
                required
            },
            contact_id: {
                required
            },
            status: {
                required
            },
            max_subscribers: {
                numeric
            },
            vat_rate: {
                required,
                between: this.formData.add_vat ? between(1, 100) : between(0, 100)
            },
            subscriber_email_template_id: {
                contactReseller: contactReseller('subscriber_email_template_id')
            },
            passreset_email_template_id: {
                contactReseller: contactReseller('passreset_email_template_id')
            },
            invoice_email_template_id: {
                contactReseller: contactReseller('invoice_email_template_id')
            },
            invoice_template_id: {
                contactReseller: contactReseller('invoice_template_id')
            }
        }
        // only the field of the chosen billing definition is sent, so only that one is validated
        if (this.hasBillingProfileField) {
            formData.billing_profile_id = {
                required,
                contactReseller: contactReseller('billing_profile_id')
            }
        }
        if (this.isPackageDefinition && !this.hasStoredPackage) {
            formData.profile_package_id = {
                required,
                contactReseller: contactReseller('profile_package_id')
            }
        }
        if (this.isScheduleDefinition) {
            formData.billing_profiles = {
                $each: helpers.forEach({
                    profile_id: {
                        required
                    },
                    start: {
                        required
                    }
                })
            }
        }
        return { formData }
    },
    computed: {
        ...mapGetters('user', [
            'hasCapability'
        ]),
        ...mapGetters('customers', [
            'customerStatusOptions'
        ]),
        productOptions () {
            const options = [
                {
                    label: this.$t('Basic SIP Account'),
                    value: 'sipaccount'
                }
            ]
            if (this.hasCapability('cloudpbx')) {
                options.push({
                    label: this.$t('Cloud PBX Account'),
                    value: 'pbxaccount'
                })
            }
            return options
        },
        contactFilterResellerId () {
            return this.initialContact?.reseller_id ?? this.resellerId
        },
        isContactNeededFirst () {
            // an admin bound to one reseller doesn't need a contact first: the API limits what they see
            return !this.hasEntityData && !this.resellerId && !this.formData.contact_id &&
                this.$aclColumn('create', 'customercontacts', 'reseller_id')
        },
        creationFormData () {
            // a form restored after a nested creation needs the reseller its values belong to
            return { ...this.formData, reseller_id: this.customerResellerId }
        },
        isPackageDefinition () {
            return this.formData.billing_profile_definition === BILLING_DEFINITION.PACKAGE
        },
        isScheduleDefinition () {
            return this.formData.billing_profile_definition === BILLING_DEFINITION.SCHEDULE
        },
        hasStoredPackage () {
            const packageId = this.initialFormData?.profile_package_id
            return this.hasEntityData && packageId !== null && packageId !== undefined
        },
        hasStoredSchedules () {
            return this.hasEntityData && this.initialFormData?.billing_profiles?.length > 0
        },
        billingDefinitionOptions () {
            return [
                {
                    label: this.$t('Single Profile'),
                    value: BILLING_DEFINITION.PROFILE,
                    attrs: { 'data-cy': 'customer-billing-definition-id' }
                },
                {
                    label: this.$t('Scheduled Profiles'),
                    value: BILLING_DEFINITION.SCHEDULE,
                    attrs: { 'data-cy': 'customer-billing-definition-profiles' }
                },
                {
                    label: this.$t('Profile Package'),
                    value: BILLING_DEFINITION.PACKAGE,
                    attrs: { 'data-cy': 'customer-billing-definition-package' }
                }
            ]
        },
        hasBillingProfileField () {
            // a schedule cannot change the current billing profile of a stored customer
            return !this.isPackageDefinition && !(this.hasEntityData && this.isScheduleDefinition)
        },
        storedBillingSummary () {
            // what the customer has now, whichever definition is chosen below
            const summary = []
            const profileId = this.initialFormData?.billing_profile_id
            if (this.hasEntityData && profileId) {
                summary.push({
                    label: this.$t('Active now'),
                    value: billingProfileLabel(this.billingProfile) ?? `#${profileId}`,
                    dataCy: 'customer-billing-status-profile'
                })
            }
            if (this.hasStoredPackage) {
                summary.push({
                    label: this.$t('Package'),
                    value: this.profilePackageInitialOption?.label,
                    dataCy: 'customer-billing-status-package'
                })
            }
            return summary
        },
        billingProfileFieldLabel () {
            return this.isScheduleDefinition && !this.hasEntityData
                ? this.$t('Initial Billing Profile')
                : this.$t('Active Billing Profile')
        },
        isStoredBillingChanged () {
            return this.hasEntityData && Object.hasOwn(this.changedCustomerFields, 'billing_profile_definition')
        },
        billingNotes () {
            return this.hasEntityData ? this.editBillingNotes : this.creationBillingNotes
        },
        creationBillingNotes () {
            return this.isScheduleDefinition
                ? [{
                    text: this.$t('An initial billing profile, plus changes planned in advance.'),
                    dataCy: 'customer-billing-schedule-note'
                }]
                : []
        },
        editBillingNotes () {
            // what saving does is told only once there is a change to save
            if (!this.isStoredBillingChanged) {
                return []
            }
            const notes = []
            if (!this.isScheduleDefinition) {
                notes.push({
                    text: this.billingChangeText,
                    dataCy: 'customer-billing-change-note'
                })
                if (this.hasStoredSchedules) {
                    notes.push({
                        text: this.isPackageDefinition
                            ? this.$t('The scheduled changes of the billing profile are kept and will still take effect.')
                            : this.$t('The scheduled changes are kept. To change or remove them, use Scheduled Profiles.'),
                        dataCy: 'customer-billing-schedules-kept'
                    })
                }
            }
            if (this.hasStoredPackage && !this.isPackageDefinition) {
                notes.push({
                    text: this.$t('Profile package {name} stays assigned until you clear it in Profile Package.', { name: this.profilePackageInitialOption?.label }),
                    dataCy: 'customer-billing-definition-package-kept'
                })
            }
            return notes
        },
        billingChangeText () {
            if (!this.isPackageDefinition) {
                return this.$t('The new profile starts when you save.')
            }
            return this.formData.profile_package_id
                ? this.$t('The initial profiles of the package start when you save.')
                : this.$t('The current billing profiles are kept without the package.')
        },
        changedCustomerFields () {
            return customerChanges(
                this.toApiData(this.formData),
                this.toApiData(this.getInitialData)
            )
        },
        hasUnsavedData () {
            // a stored customer is saved by its changes: choosing another billing definition alone is not one
            return this.hasEntityData
                ? Object.keys(this.changedCustomerFields).length > 0
                : baseFormMixin.computed.hasUnsavedData.call(this)
        },
        billingHistoryItems () {
            const profiles = []
            const initialFormData = this.initialFormData ? prepareBillingProfileFormData(this.initialFormData) : null
            if (initialFormData && initialFormData.all_billing_profiles && this.allBillingProfiles) {
                const states = customerBillingProfileStates(this.initialFormData)
                initialFormData.all_billing_profiles.forEach((profile, index) => {
                    profiles.push({
                        profile: {
                            id: profile.profile_id,
                            label: billingProfileLabel(this.allBillingProfiles[index].profile)
                        },
                        network: {
                            id: profile.network_id,
                            label: billingNetworkLabel(this.allBillingProfiles[index].network)
                        },
                        start: billingProfileStart(profile),
                        end: profile.end,
                        icon: BILLING_PROFILE_STATE_ICON[states[index]],
                        isCurrent: states[index] === BILLING_PROFILE_STATE.CURRENT
                    })
                })
            }
            return profiles.reverse()
        },
        contactInitialOption () {
            return toOption(this.contact, contactLabel)
        },
        billingProfileInitialOption () {
            return toOption(
                this.billingProfile ?? this.selectableCreatedEntityFor('billing_profile_id'),
                billingProfileLabel
            )
        },
        profilePackageInitialOption () {
            // a reseller cannot load a package without a reseller: it is shown by its id
            const storedPackage = this.hasStoredPackage ? { id: this.initialFormData.profile_package_id } : null
            return toOption(
                this.profilePackage ?? storedPackage ?? this.selectableCreatedEntityFor('profile_package_id'),
                profilePackageLabel
            )
        },
        subscriberEmailTemplateInitialOption () {
            return toOption(
                this.subscriberEmailTemplate ?? this.selectableCreatedEntityFor('subscriber_email_template_id'),
                emailTemplateLabel
            )
        },
        passwordResetEmailTemplateInitialOption () {
            return toOption(
                this.passwordResetEmailTemplate ?? this.selectableCreatedEntityFor('passreset_email_template_id'),
                emailTemplateLabel
            )
        },
        invoiceEmailTemplateInitialOption () {
            return toOption(
                this.invoiceEmailTemplate ?? this.selectableCreatedEntityFor('invoice_email_template_id'),
                emailTemplateLabel
            )
        },
        invoiceTemplateInitialOption () {
            return toOption(
                this.invoiceTemplate ?? this.selectableCreatedEntityFor('invoice_template_id'),
                ({ name }) => name
            )
        },
        getInitialData () {
            if (this.initialFormData) {
                const initialFormData = prepareBillingProfileFormData(this.initialFormData)
                // a stored customer gets it from its data, a form restored from a creation session keeps the user's choice
                const billingDefinition = this.hasEntityData
                    ? customerBillingDefinition(initialFormData)
                    : initialFormData.billing_profile_definition ?? BILLING_DEFINITION.PROFILE
                return {
                    type: initialFormData.type,
                    contact_id: initialFormData.contact_id,
                    max_subscribers: initialFormData.max_subscribers,
                    status: initialFormData.status,
                    external_id: initialFormData.external_id,
                    vat_rate: initialFormData.vat_rate,
                    add_vat: initialFormData.add_vat,
                    subscriber_email_template_id: initialFormData.subscriber_email_template_id,
                    passreset_email_template_id: initialFormData.passreset_email_template_id,
                    invoice_email_template_id: initialFormData.invoice_email_template_id,
                    invoice_template_id: initialFormData.invoice_template_id,
                    billing_profile_definition: billingDefinition,
                    billing_profile_id: initialFormData.billing_profile_id,
                    billing_profiles: initialFormData.billing_profiles,
                    profile_package_id: initialFormData.profile_package_id
                }
            }
            return {
                type: 'sipaccount',
                contact_id: null,
                max_subscribers: null,
                status: 'active',
                external_id: null,
                vat_rate: 0,
                add_vat: false,
                subscriber_email_template_id: null,
                passreset_email_template_id: null,
                invoice_email_template_id: null,
                invoice_template_id: null,
                billing_profile_definition: BILLING_DEFINITION.PROFILE,
                billing_profile_id: null,
                billing_profiles: [],
                profile_package_id: null
            }
        }
    },
    created () {
        this.contact = this.initialContact ?? this.createdEntityFor('contact_id')
        const restoredResellerId = this.hasEntityData ? null : this.initialFormData?.reseller_id
        this.customerResellerId = restoredResellerId ?? this.contactFilterResellerId
        this.setCustomerReseller(this.contact?.reseller_id)
    },
    mounted () {
        // the user is told right after coming back from the creation form, not only when saving
        RESELLER_FIELDS
            .filter((field) => this.isCreatedEntityOfOtherReseller(field))
            .forEach((field) => this.validateField(field))
    },
    methods: {
        // by id and not by position, which changes when a row is deleted
        scheduledProfileInitialOption (profileId) {
            const stored = this.billingProfiles?.find((item) => item?.profile?.id === profileId)
            return toOption(stored?.profile, billingProfileLabel)
        },
        scheduledNetworkInitialOption (networkId) {
            const stored = this.billingProfiles?.find((item) => item?.network && item.network.id === networkId)
            return toOption(stored?.network, billingNetworkLabel)
        },
        toApiData (formData) {
            return normalizeCustomerFields(prepareBillingProfileFormData(formData, false))
        },
        addScheduledProfile () {
            this.formData.billing_profiles.push({
                start: null,
                end: null,
                profile_id: null,
                network_id: null
            })
        },
        deleteScheduledProfile (index) {
            this.formData.billing_profiles.splice(index, 1)
        },
        setScheduledProfilePeriod (index, period) {
            this.formData.billing_profiles[index].start = period.start
            this.formData.billing_profiles[index].end = period.end
        },
        prepareSubmitData (submitData) {
            if (this.hasEntityData) {
                return { id: submitData.id, ...this.changedCustomerFields }
            }
            return buildCustomerBillingPayload(this.toApiData(submitData))
        },
        selectContact (contact) {
            this.contact = contact ?? null
            this.setCustomerReseller(contact?.reseller_id)
        },
        setCustomerReseller (resellerId) {
            if (!resellerId || resellerId === this.customerResellerId) {
                return
            }
            const hadReseller = !!this.customerResellerId
            this.customerResellerId = resellerId
            if (hadReseller && !this.hasEntityData && hasResellerData(this.formData)) {
                this.formData = withoutResellerData(this.formData)
                showGlobalWarningMessage(this.$t('Billing and templates were cleared: the contact belongs to another reseller.'))
            }
        },
        selectableCreatedEntityFor (field) {
            const entity = this.createdEntityFor(field)
            const isSelected = !!entity && entity.id === this.formData[field]
            return isSelected || !isOfOtherReseller(entity, this.customerResellerId) ? entity : null
        },
        isCreatedEntityOfOtherReseller (field) {
            // the lists offer only data of the contact's reseller, the create forms all resellers
            const entity = this.createdEntityFor(field)
            return !!entity && entity.id === this.formData[field] && isOfOtherReseller(entity, this.customerResellerId)
        },
        postReset () {
            this.contact = this.initialContact
            this.customerResellerId = this.contactFilterResellerId
        }
    }
}
</script>
