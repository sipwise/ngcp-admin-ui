# Component Framework

## How to migrate a CreationForm

First create a new page component under `src/pages/<module>` and follow the naming convention `Aui<Entity>Creation.vue`. It wraps the form in `<aui-base-add-page>`, which passes `initialFormData` and `loading` to its default slot.

The form itself goes in `src/components/edit-forms`, named `Aui<Entity>Form.vue`. Its root element must be a `q-form`, directly or through `<aui-base-form>` (which renders one): the page wrappers use it to find the form.

### Form contract

Every form:

- takes the props `initialFormData` and `loading`;
- emits `has-unsaved-data` (Boolean) and `has-invalid-data` (Boolean) whenever they change;
- emits `submit` with the validated data (`(data, additionalData)` in Options API forms);
- exposes `reset()` and `submit()`, and passes `loading`, `hasUnsavedData`, `hasInvalidData`, `reset` and `submit` to an `actions` slot, where the page puts its buttons.

New forms use `<script setup>` and the `useBaseForm()` composable (`src/composables/useBaseForm.js`), which implements all of this on top of vuelidate 2. Reference: `components/edit-forms/AuiNewInvoiceTemplate.vue`.

```vue
<template>
    <aui-base-form
        layout="12"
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
        <template #col-1>
            <!-- fields bound to formData, with hasFieldError / getFieldError -->
        </template>
    </aui-base-form>
</template>

<script setup>
import AuiBaseForm from 'components/edit-forms/AuiBaseForm'
import { useBaseForm } from 'src/composables/useBaseForm'

defineOptions({ name: 'AuiEntityForm' })

const props = defineProps({
    initialFormData: { type: Object, default: undefined },
    loading: { type: Boolean, default: false }
})
const emit = defineEmits(['has-unsaved-data', 'has-invalid-data', 'submit'])

const {
    formData, hasUnsavedData, hasInvalidData, hasFieldError, getFieldError, reset, submit
} = useBaseForm({
    initialData: () => props.initialFormData,
    validations: () => ({ /* vuelidate rules for formData */ }),
    emit
})

defineExpose({ reset, submit })
</script>
```

Existing Options API forms get the same contract from the `base-form` mixin (`src/mixins/base-form.js`): they override `getDefaultData`, `getSubmitData`, `validations` and so on.

### Putting the page and the form together

```vue
<template>
    <aui-base-add-page>
        <template #default="{ initialFormData }">
            <aui-entity-form
                :initial-form-data="initialFormData"
                :loading="loading"
                @submit="create"
            >
                <template #actions="{ loading: formLoading, hasInvalidData, submit }">
                    <aui-form-actions-creation
                        :loading="formLoading"
                        :has-invalid-data="hasInvalidData"
                        @submit="submit"
                    />
                </template>
            </aui-entity-form>
        </template>
    </aui-base-add-page>
</template>
```

The full example is `pages/invoice-templates/AuiInvoiceTemplatesCreation.vue`: it creates the entity through a composable, shows a success message and, when the form was opened from another form (`useCreationSession`), returns to it.

## How to migrate an EditForm

Edit pages wrap the same form in `<aui-base-edit-context>`, which passes the loaded resource as `initialFormData`. Reference: `pages/invoice-templates/AuiInvoiceTemplatesEdit.vue` with `AuiInvoiceTemplatesContext.vue`.
