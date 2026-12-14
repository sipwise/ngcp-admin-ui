export function resetStatistics (state, section) {
    state.statistics[section] = {}
    state.statisticsHasError[section] = false
}

export function statisticsLoaded (state, { section, data, hasError = false }) {
    state.statistics[section] = data
    state.statisticsHasError[section] = hasError
}
