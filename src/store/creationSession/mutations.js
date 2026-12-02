function selectedEntities (createdEntities, formData) {
    return Object.fromEntries(
        Object.entries(createdEntities ?? {}).filter(([field, entity]) => formData?.[field] === entity.id)
    )
}

export function goToNextForm (state, { fromPath, toPath, formData, field }) {
    const createdEntities = selectedEntities(state.currentCreatedEntities, formData)
    state.currentFromPath = null
    state.currentFormData = null
    state.currentCreatedEntities = {}
    state.forms.push({
        toPath,
        fromPath,
        formData,
        field,
        createdEntities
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
        state.currentCreatedEntities = hasCreatedEntity
            ? { ...session.createdEntities, [session.field]: entity }
            : { ...session.createdEntities }
    } else {
        state.currentFromPath = null
        state.currentFormData = null
        state.currentCreatedEntities = {}
    }
}

export function enterSession (state, { originPath = null }) {
    state.currentFromPath = null
    state.currentFormData = null
    state.currentCreatedEntities = {}
    state.forms = []
    state.active = true
    state.originPath = originPath
}

export function leaveSession (state) {
    state.currentFromPath = null
    state.currentFormData = null
    state.currentCreatedEntities = {}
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
        state.currentCreatedEntities = { ...session.createdEntities }
    }
}
