# Data Layer

## Table of Contents

- [NGCP API](#ngcp-api)
- [aui-data-table Component](#aui-data-table-component)
- [Error Handling](#error-handling)
- [Component-level Error Handling](#component-level-error-handling)
- [Vuex Store and Store Generators](#vuex-store-and-store-generators)

## NGCP API

The application uses a centralized API module `src/api/ngcpAPI.js` that provides standardized functions for interacting with the NGCP backend:

Most functions take one options object; the path is `resource/resourceId`, or `options.path` when there is no `resource`. They return the axios response unless noted.

- `apiGet({ resource, resourceId, path, config })` - Fetch a resource or a raw list response. `config` is the axios config (`params`, `headers`, ...)
- `apiGetList({ resource, params, headers, rows })` - Fetch one page and return `{ items, lastPage, totalItems }`
- `apiGetPaginatedList(options, pagination)` - Build `page`/`rows`/`order_by`/search params from a Quasar table `pagination` and the `options` (`resource`, `filter`, `resourceSearchField`, `resourceSearchWildcard`, `resourceDefaultFilters`), then call `apiGetList`
- `apiFetchEntity(resource, resourceId, config)` - Fetch a single entity and return its body
- `apiFetchEntityAndRelations(resource, resourceId, relations)` - Fetch an entity and the entities its `*_id` fields point to
- `apiPost({ resource, data, config })` - Create (`Prefer: return=representation`); `apiPostMinimal` and `apiPostBlob` are variants
- `apiPut({ resource, resourceId, data, config })` - Replace; `apiPutMinimal` is a variant
- `apiPatch({ resource, resourceId, method, field, value, config })` - One JSON-Patch operation (`method` is the `op`). Prefer the wrappers `apiPatchReplace`, `apiPatchAdd`, `apiPatchReplaceFull`, `apiPatchRemoveFull`
- `apiDelete({ resource, resourceId, path, config })` - Delete
- `apiCreateCancelObject()` - Create a cancel token for a request
- `apiIsCanceledRequest(exception)` - Check whether an error comes from a canceled request

### Response normalisation

`initAPI` (`src/api/ngcpAPI.js`) registers a response interceptor, `normaliseApiResponseBody`, so callers see one list shape for both APIs:

- API v1 (HAL): the items under `_embedded` become `response.data.items`, without their `_links`.
- API v2 (`v2/…` resources, NestJS): `{ data, total_count }` becomes `items`, and `data` is removed.
- In both cases `total_count` becomes `totalCount`.

`apiGetList` relies on this: it returns `items` (or `[response.data]` for a single object) and `totalItems` from `totalCount`. Request interceptors add the JWT, the `X-NGCP-Admin-UI: 1` header, the JSON / JSON-Patch content type, and `soft_expand=1` whenever `expand` is set.

### API Function Selection Guide

When working with tables and lists, use:

- `apiGetPaginatedList` - For table components that need pagination, sorting and filtering
- `apiGetList` - For simpler list retrieval without complex pagination requirements

The `apiGetPaginatedList` function builds on top of `apiGetList` and adds:

- Advanced sorting (`order_by`, `order_by_direction`)
- Support for object and string filtering
- Wildcard support for text searches
- Special handling for different API versions
- "All rows" request handling

**Note:** Some data retrieval still uses the outdated `ngcpPanelAPI`. Please do not use methods in that file as we are working to deprecate them.

## aui-data-table Component

The `aui-data-table` component provides a comprehensive data grid solution with built-in support for server-side pagination, filtering, sorting, and CRUD operations.

### Component Structure and Mixins

This is a [Vue2 Concept](https://v2.vuejs.org/v2/guide/mixins), ideally we will migrate to Vue3 soon.
The `aui-data-table` component works best with two key mixins:

```js
// Import mixins in your component
import dataTable from 'src/mixins/data-table'
import dataTableColumn from 'src/mixins/data-table-column'

export default {
    // Use the mixins
    mixins: [
        dataTable,
        dataTableColumn
    ],
    // ...
}
```

These mixins provide:

- `dataTable`: Core data loading functionality, pagination, and CRUD operations
- `dataTableColumn`: Helpers for column configuration and formatting

### Declarative Configuration

The component can be configured declaratively through props:

```js
// Example from AuiSubscriberList.vue
<aui-data-table
    ref="dataTable"
    :title="$t('Subscribers')"
    table-id="subscribers"
    resource="subscribers"
    resource-type="api"
    resource-search-field="username"
    :resource-search-wildcard="true"
    :resource-singular="$t('Subscriber')"
    :columns="columns"
    :deletable="true"
    :editable="true"
    :searchable="true"
    :row-actions="rowActions"
    :search-criteria-config="searchCriteriaConfig"
/>
```

### Core Properties

- `table-id`: Identifier for the table
- `resource`: API resource to fetch data from
- `resource-type` (required): `api` for the REST API, or `ajax` for the legacy ngcp-panel AJAX endpoints (with `resource-alt`)
- `resource-search-field`: Default field for quick search
- `resource-search-wildcard`: Enable wildcard searching
- `resource-singular`: Singular form of the resource name for labels
- `columns`: Column configuration array
- `deletable`: Enable delete functionality
- `editable`: Show the edit actions (still gated by `$aclCan('update', 'entity.<resource>')`). Inline cell editing is per column: `editable` plus a `component` in the column definition
- `searchable`: Enable search functionality
- `row-actions`: Custom actions for rows
- `search-criteria-config`: Advanced search configuration

### Data Retrieval: Server-Side Processing

The component dispatches its `data-request-action` prop, `dataTable/request` by default (`src/store/dataTable/actions.js`). That action calls `apiGetPaginatedList` (or `ajaxGetPaginatedList` for `resource-type="ajax"`) and stores the rows in the `dataTable` module, keyed by `table-id`. This covers:

- Initial load on mount
- Pagination handling
- Sorting by columns
- Filtering with simple and advanced search

### Store Integration

Tables don't use the SelectLazy store generator: that is for `AuiSelectLazy` dropdowns (see [Store Generator: "SelectLazy" type](#store-generator-selectlazy-type)). Load extra data for a page through the entity's own store module with `mapActions`/`mapState` (Options API) or a composable (`<script setup>`, see `doc/composition-api.md`):

```js
import { mapActions, mapState } from 'vuex'

export default {
    computed: {
        ...mapState('subscribers', [
            'is2FaEnabled'
        ])
    },
    methods: {
        ...mapActions('subscribers', [
            'resetSubscriberOtp',
            'getSubscriber2FAPreferences'
        ])
    }
}
```

## Error Handling

Error handling is standardized across the application using multiple layers of protection. These layers act as complementary safety nets to ensure errors are captured, processed consistently, and surfaced to the user appropriately.

### Global Error Handling Systems

The application provides three global error handling mechanisms:

**1. Vue Error Handler (`vueGlobalErrorHandler`)**

```javascript
app.config.errorHandler = vueGlobalErrorHandler
```

This handler catches exceptions that occur inside Vue-managed code, such as:

- Component lifecycle hooks (`mounted`, `created`, etc.)
- Watchers
- Event handlers (``@click``, ``@submit``, etc.)
- Component rendering logic
When Vue detects an exception during component execution, it forwards the error to this handler.

**Purpose: Catch component-related runtime errors.**

**2. Global Promise Rejection Handler (`onGlobalPromiseRejection`)**

```javascript
window.addEventListener('unhandledrejection', ...)
```

This handler catches Promise rejections that are not explicitly handled.
Example:

```javascript
async function load() {
    throw new Error('Hey I am an error')
}

load() // forgot await or catch
```

Without a local try/catch or .catch(), the rejection is captured by the global handler.

**Purpose: Catch forgotten .catch() calls and missing await error handling.**

**3. Store Action Decorator (`storeExceptionsDecorator`)**
All Vuex actions are wrapped by a decorator that provides centralized error processing.

```javascript
actions[actionName] = async function (...) {
    try {
        return await originalAction(...)
    } catch (error) {
        processError(error)
        throw error
    }
}
```

When a Vuex action throws:
processError() is executed.
A global notification can be scheduled.
The original error is re-thrown so callers can still handle it locally if needed.
This means code such as `await store.dispatch('users/load')` will automatically participate in the centralized error handling flow.

**Purpose: Provide consistent error processing for all Vuex actions while preserving normal exception propagation.**

### API Global Error Interceptors

At the API layer, all HTTP errors are handled through axios interceptors:

- Response Error Handling: Errors from non-2xx HTTP responses are caught and normalized before reaching the caller
- Error Normalization: Two functions in `src/api/common` handle error normalization:
  - `handleRequestError` (exported) — Mutates the `AxiosError` in-place: extracts the message from `response.data.message` (for API v2 adding the single failures of `response.data.errors`, see [API v2 Error Body](#api-v2-error-body)), patches `response.data.message` with the normalized string, and re-throws the same `AxiosError`. When the response has no usable JSON message — e.g. a 502/503/504 rendered as an nginx HTML error page instead of JSON — it falls back to `getHttpErrorMessage` (`src/helpers/http-error.js`), which parses the real status/reason (from the nginx `<title>`, or `statusText`) instead of surfacing axios's generic "Request failed with status code NNN". This is the single chokepoint used by every `apiGet`/`apiPost`/`apiPut`/`apiPatch`/`apiDelete` call in `ngcpAPI.js` (and `ajaxGet`/`ajaxPost` in `ngcpPanelAPI.js`), so it also covers `apiGetPaginatedList`/`apiGetList` — the data-fetch path behind `aui-data-table` — without each call site needing its own error handling.
  - `handleResponseError` (private) — Converts the error into a typed `ApiResponseError` with a clean `code` and `message` string. Only the older `get`/`post`/`patch` helpers in `src/api/common.js` use it, not `ngcpAPI.js`.
- Authentication Handling: `interceptorRejection` treats a `401`, a `403` with the message "invalid user", or a redirect to `/login` as an expired session: it shows the session-expired message and logs out

The interceptor system is set up once when the API module initializes:

```js
// authTokenInterceptor injects the JWT into every outgoing request
// interceptorRejection handles 401/403 session expiry
const interceptorRejection = getInterceptorRejectionFunction(logoutFunc, getLogoutMessage)
httpApi.interceptors.request.use(authTokenInterceptor, interceptorRejection)
```

### Consistent Error Catching in API Methods

Each API method in `ngcpAPI.js` follows the same pattern, ensuring errors are always normalized:

```js
export async function apiGet(options) {
    // ...API call implementation...
    return httpApi.get(path, options.config).catch(handleRequestError)
}
```

### API v2 Error Body

Every API v2 (`v2/…` resources) error has the same body. `message` is only a summary; the single failures are in `errors`, one entry per failed check, in request order:

```json
{
    "statusCode": 422,
    "error": "Unprocessable Entity",
    "errorCode": "VALIDATION_FAILED",
    "message": "Validation failed",
    "errors": [
        { "pointer": "/1/status", "code": "isEnum", "message": "status must be one of the following values: active, terminated" }
    ]
}
```

- `errorCode` is machine-readable: `VALIDATION_FAILED`, `INVALID_PARAMETER`, `INVALID_JSON_PATCH`, `JSON_PATCH_CONFLICT`, an API error key such as `RESELLER_ID_INVALID`, or the status name (`NOT_FOUND`). Branch on `errorCode` and `errors[].code`, never on the texts.
- An entry has a `pointer` (JSON Pointer into the request body: `/email`, `/<index>/email` in a bulk POST, `/<row>/email` in a CSV import, rows counted from 0 after the header) or a `parameter` (path or query parameter).
- Item errors are not only 422: they can also be 400, 403 or 409, so check `errors`/`errorCode` rather than the status alone.

The full description is in the Errors section of the REST API guide.

The helpers in `src/helpers/http-error.js`:

- `getApiErrorMessage(data, formatEntry)` builds the text `handleRequestError` shows: `"Validation failed: Status must be one of …"`, or only the failures when the summary repeats the first one. Pass `formatEntry` to add a location to each entry.
- `getApiErrorSummary(data)` returns the summary, or null when it repeats the first failure, for callers that lay out the failures themselves. After `handleRequestError` the API summary is in `err.apiMessage`, because `response.data.message` already holds the full text: pass `{ ...err.response.data, message: err.apiMessage }`.
- `getApiErrorEntriesForItem(data, key)` returns the entries of one item of a bulk request (pointer `/<key>` or `/<key>/…`; the key is the index for an array body (POST) and the id for a body keyed by id (PUT/PATCH)), e.g. to show the error on the right row as in `updateCustomerSpeedDials` (`store/customers/actions.js`).

For uploads (CSV or iCalendar files) that fail per line, `src/helpers/upload-errors.js` does this layout for you:

- `withUploadErrors(request, getLabel)` runs the request; when the API answers with `errors`, it shows them one per line, each after the bold label `getLabel(pointer)` returns (none for `null`), through `showGlobalErrorHtml` (texts escaped with `escapeHtml`). It then throws an error already marked as handled.
- `showUploadErrors(data, getLabel)` does only the display part.

Used by the phonebook CSV import (`store/phonebookEntries/actions.js`, label = the CSV line) and the time set iCalendar upload (`store/timeSets/actions.js`, label = the event).

A new v2 call through the `ngcpAPI.js` methods needs nothing else for the notification. Showing errors on single fields or rows, or adding the location to the text, is up to the caller, which still has `err.response.data.errors`.

### Request Cancellation Support

The API module provides tools to prevent errors from canceled requests (e.g., when navigating away):

- `apiCreateCancelObject()` creates a cancellation token
- `apiIsCanceledRequest()` helps identify canceled request errors
- Components can safely cancel in-flight requests during unmount

### Component-level Error Handling

In components, use error handling helpers in `src/helpers/ui`:

- `showGlobalErrorMessage()` displays consistent error notifications
- `showGlobalSuccessMessage()` shows success messages

This multi-layered approach ensures that errors are handled consistently throughout the application. Component errors, unhandled Promise rejections, Vuex action failures, API failures, and user-facing notifications all work together to provide a reliable and predictable error handling experience.

## Vuex Store and Store Generators

For state management in our application we use [vuex](https://vuex.vuejs.org) along with custom store generators to simplify common patterns.

### Store Generator Configuration

Store generators reduce boilerplate by creating standard store objects based on configuration:

```js
export default {
    namespaced: true,
    generatorConfig: {
        // "Store Generator Type" with configuration items
        // Different generators have different configuration options
        SelectLazy: [{
            // unique name of a Store Generator in current module
            name: 'someName1',
            // ... other config options
        }, {
            name: 'someName2',
            // ... other config options
        }]
    }
}
```

### Store Generator: "SelectLazy" type

`SelectLazy` generator type simplifies store objects creation to work with `AuiSelectLazy` component, which requires store action to support filtering and lazy loading data.

```js
// General structure of a "SelectLazy" generator configuration
const generatorConfigItem = {
    name, // {string} - unique name within module
    accumulateData, // {boolean = true} - whether to accumulate data across requests
    apiOptions,  // {object} - passed to apiGetList
    actionPayloadTransformationFn, // {function} - transforms action payload
    defaultOptionsGetterFn, // {function} - optional, transforms items for display
    injectOptionForEmptyList // {boolean = false} - adds placeholder for empty lists
}
```

For each item from `generatorConfig` there will be created a standard bunch of Store objects and will be added into the store module.
For config like:

```js
const storeModule = {
    namespaced: true,
    generatorConfig: {
        SelectLazy: [{
            name: 'test',
            ...
        }]
    }
}
```

We will get something like (simplified):

```js
const updatedModule = {
    namespaced: true,
    actions: {
        test ({ commit }, payload) {
            const params = actionPayloadTransformationFn(payload)
            commit('testSuccess', apiGetList(params))
        }
    },
    mutations: {
        testSuccess (state, data) { state.test_data = data }
    },
    getters: {
        testOptions() { return state.test_data }
    },
    state() {
        test_data: [],
        test_dataTotalCount: 0,
        test_requestParams: {},
        test_loading: false
    }
}
```

**Note:** Real names of all created objects you can get by using `function storeGeneratorNames ({ namespace, generatorName, generatorType })`

### Payload Transformation

The `actionPayloadTransformationFn` transforms UI parameters to API parameters. You can configure it in generatorConfig.
It receives the payload the component dispatched and returns the query `params` the generator passes to `apiGetList` (merged with `apiOptions`). It typically calls `defaultFilterPayloadTransformation` (`src/api/common.js`), then adds or renames params for the resource. Shared transformations live in `src/store/selectLazy/generatorConfig.js`.

Example of how they work together:

1. `AuiSelectLazy` dispatches the generated action with a payload: the typed filter (a string or `{ filter, page, ... }`).
2. The generated action calls `actionPayloadTransformationFn(payload)`.
3. That function usually calls `defaultFilterPayloadTransformation(payload)`, then adds resource-specific params.
4. The action calls `apiGetList({ ...apiOptions, params })`, and fills in missing pages when `accumulateData` is on.

```js
// src/api/common.js (simplified): the typed text becomes a wildcard search on `name`
export function defaultFilterPayloadTransformation (payload) {
    const transformedPayload = typeof payload === 'string'
        ? { filter: payload }
        : { ...payload }
    const filter = (transformedPayload.filter ?? '').trim()
    delete transformedPayload.filter
    if (filter.length > 0) {
        transformedPayload.name = `*${filter}*`
    }
    return transformedPayload
}

// src/store/selectLazy/generatorConfig.js: contacts are searched by email,
// and `resellerId` becomes the `reseller_id` filter
function contactPayloadTransformationFn (payload) {
    let transformedPayload = defaultFilterPayloadTransformation(payload)
    transformedPayload.email = transformedPayload.name
    delete transformedPayload.name
    transformedPayload = resellerPayloadTransformation(transformedPayload)
    return transformedPayload
}
```

### Example Store Configuration

```js
// Example store module with SelectLazy generator
export default {
    // "Store Generator Type name" with the list of configuration items for that generator
    // Note: different generators might have different configuration options
    namespaced: true,
    generatorConfig: {
        SelectLazy: [{
            // unique name of a Store Generator in current module
            name: 'emailTemplatesList',
            // means that we have to cache backend data in a certain way for some requests to backend
            // it's used to provide proper data look for AuiSelectLazy infinite scroll
            accumulateData: true,
            // base config options for "apiGetList" underlying function
            apiOptions: {
                // ngcp API entrypoint
                resource: 'emailtemplates'
            },
            // used for: action(payload) -> transform(payload) -> apiGetList
            actionPayloadTransformationFn,
            // used for: getter -> storeData.map(defaultOptionsGetterFn)
            // if true" - getter will return special "data not available" item if state is empty
            defaultOptionsGetterFn: (item) => ({
                label: '#' + item.id + ' - ' + item.name,
                value: item.id
            }),
            injectOptionForEmptyList: true
        }]
    }
}
```
