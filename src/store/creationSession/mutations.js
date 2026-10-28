export function goToNextForm (state, { fromPath, toPath, formData, field }) {
    state.currentFromPath = null
    state.currentFormData = null
    state.currentField = null
    state.currentCreatedEntity = null
    state.forms.push({
        toPath,
        fromPath,
        formData,
        field
    })
}

export function goToPrevForm (state, { entity } = {}) {
    if (state.forms && state.forms.length > 0) {
        const session = state.forms.pop()
        const hasCreatedEntity = !!(session.field && entity)
        state.currentFromPath = session.fromPath
        state.currentFormData = hasCreatedEntity
            ? { ...session.formData, [session.field]: entity.id }
            : session.formData
        state.currentField = hasCreatedEntity ? session.field : null
        state.currentCreatedEntity = hasCreatedEntity ? entity : null
    } else {
        state.currentFromPath = null
        state.currentFormData = null
        state.currentField = null
        state.currentCreatedEntity = null
    }
}

export function enterSession (state, { originPath = null }) {
    state.currentFromPath = null
    state.currentFormData = null
    state.currentField = null
    state.currentCreatedEntity = null
    state.forms = []
    state.active = true
    state.originPath = originPath
}

export function leaveSession (state) {
    state.currentFromPath = null
    state.currentFormData = null
    state.currentField = null
    state.currentCreatedEntity = null
    state.forms = []
    state.active = false
    state.originPath = null
}

export function formToForm (state, { fromPath, toPath }) {
    const lastForm = state.forms[state.forms.length - 1]
    if (lastForm && lastForm.fromPath === toPath && lastForm.toPath === fromPath) {
        const session = state.forms.pop()
        state.currentFromPath = session.fromPath
        state.currentFormData = session.formData
        state.currentField = null
        state.currentCreatedEntity = null
    }
}
