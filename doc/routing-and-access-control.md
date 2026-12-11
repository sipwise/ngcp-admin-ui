# Routing & Access Control (detailed)

This document describes the routing system, route guards and ACL integration used in the application, with concrete examples from the repo.

## Key files
- `src/router/index.js` — router setup; `src/router/routes.js` assembles the per-module route arrays from `src/router/module-routes/*.js` (add new routes there)
- `src/boot/acl.js` — registers the global route guard and bootstraps ACL helpers (see example below)
- `src/acl/*` — ACL implementation: one permission file per admin role, mapped in `src/acl/index.js` (helpers: `aclCan`, `aclSet`, ...)
- `src/boot/route-helper.js` — builds the logical route tree and defines `$routeMeta` (on the app and on the store), used by the guard, menus and breadcrumbs
- `src/router/common.js` — common router constants (e.g. `PATH_ERROR_403`) and route factories (`createJournalRoute`, ...)

## High-level behavior
- A global router guard runs on every navigation and decides whether the route is accessible for the current user.
- The guard delegates the access decision to `store.$routeMeta.$isRouteAccessible(to, user)`.
- If access is denied the router redirects to a 403 error route (`PATH_ERROR_403`).
- ACL helpers are initialized from the user's permissions and exposed globally for components/templates.
- There is no `requiresAuth` meta. Authentication is a separate global guard in `src/boot/auth.js`: without a JWT every route except the public ones (login, password recovery) redirects to `PATH_LOGIN`; with a JWT, `/` and the login page redirect into the app. A 401 from the API logs the user out.

## 404 Not Found Handling
- In non-SSR builds, the final `/:pathMatch(.*)` route displays `AuiPageError404` for unmatched URLs.
- The 404 page uses `MainLayout`, so the navigation bar and side menu remain visible.
- Keep a module-specific catch-all while that module contains proxied pages. This should be removed after the last proxied page is migrated.

## Global guard
The guard is registered in `src/boot/acl.js`. This is the authoritative check for route access:

```js
//ngcp-admin-ui/src/boot/acl.js
router.beforeEach((to, from, next) => {
    if (store.$routeMeta.$isRouteAccessible(to, store.state.user.user)) {
        next()
    } else {
        next(PATH_ERROR_403)
    }
})
// ...existing code...
```

Notes:
- `store.$routeMeta.$isRouteAccessible` is the function that evaluates route meta against the current `store.state.user.user`.
- `PATH_ERROR_403` is a router constant used to redirect unauthorized access.

## How route metadata is used
Each route can include a `meta` object used by the guard and by UI code. The guard expects route-specific access rules inside `meta`. Common meta fields used across the repo:

- `meta.$p` — `{ operation, resource }`, the permission the guard checks (`resource` is `entity.<api-resource>` or `page.<x>`)
- `meta.capability` — a user capability the guard requires (e.g. `'cloudpbx'`, checked with the `user/hasCapability` getter)
- `meta.platformInfo` — a path in `platformInfo` that must be truthy for the guard (e.g. `'batch_provisioning'`, `'callflow'`, `'voucher'`)
- `meta.platformVersions` — platform types allowed by the guard (e.g. `[PLATFORM_PRO, PLATFORM_CARRIER]`), compared to `platformInfo.type`
- `meta.licenses` — licenses the page needs. Not checked by the guard: `MainLayout` and `AuiDetailsPage` hide the menu and show a banner instead (see [License Handling](#license-handling-in-carrierpro-vs-ce-platforms))
- `get label` — getter that provides the human-friendly route name (menu builders, breadcrumbs or UI code read route.meta.label to render the label. )
- `parentPath` — used by menu builders to determine parent-child relationships between routes
- `children` — used by menu builders to define child routes
- `contextRoot` — used by menu builders to group routes under a common root. Marks this route as the "resource context" or root page for an entity instance (the page that represents a single resource and hosts child views).
- `contextLabel` - used to compute a dynamic, resource-specific label for "context" routes (the routes that represent a single resource instance, i.e. routes with meta.contextRoot = true).
- `icon` — used by menu builders to show an icon for the route
- `hideFromPageMenu` — tells the UI not to show that route in the page-level/context menu (the list of actions/child pages shown inside a resource page).

Example route (from `src/router/module-routes/header-manipulations.js`):

```js
{
    name: 'headerRuleConditionContext',
    path: 'conditions/:headerRuleConditionId',
    redirect: (to) => {
        return { name: 'headerRuleConditionEdit', params: to.params }
    },
    component: () => import('pages/header-manipulations-rules-conditions/AuiHeaderManipulationsRuleConditionContext'),
    props: true,
    meta: {
        $p: {
            operation: 'read',
            resource: 'entity.headerruleconditions'
        },
        contextRoot: true,
        contextLabel: ({ resourceObject }) => {
            return `#${resourceObject.id} - ${resourceObject.match_name}`
        },
        parentPath: 'headerSetList.headerSetContext.headerRules.headerRuleContext.headerRuleConditions'
},
```

## store.$routeMeta
- Defined in `src/boot/route-helper.js` and set on both `store.$routeMeta` and `app.config.globalProperties.$routeMeta`. Besides the access check it has the menu/breadcrumb helpers `$routePath`, `$routeChildren`, `$routeSiblings`, `$label`, `$icon`.
- `$isRouteAccessible(route, user)` returns true only when all of these hold:
  - `meta.$p`: `aclCan(operation, resource)`; for `entity.admins` with an `:id` param, also the per-object check (`$own`) with the user
  - `meta.platformInfo`: that path in `platformInfo` is truthy
  - `meta.capability`: the user has the capability
  - `meta.platformVersions`: includes `platformInfo.type`

Guard: `src/boot/acl.js` calls `store.$routeMeta.$isRouteAccessible`.

## ACL initialization and helpers
During boot (`src/boot/acl.js`) the user's permissions are loaded into the ACL subsystem:

```js
// ngcp-admin-ui/src/boot/acl.js
app.config.globalProperties.$aclCan = aclCan
app.config.globalProperties.$aclColumn = aclCanResourceColumn
store.$aclCan = aclCan
store.$aclSet = aclSet
store.$aclReset = aclReset
aclSet(store.getters['user/permissions'])
```

The helpers (`src/acl/index.js`):
- `aclCan(operation, resource, resourceObject?, user?)`: `operation` is `create`, `read`, `update` or `delete`; `resource` is a dotted key such as `entity.subscribers` or `page.dashboard`. Pass `resourceObject` and `user` for the per-object rules (`$own`).
  When the key has no rule for the operation (nor `$all`/`$ref`), the check falls back to the parent key **one level up only**: `entity.subscribers.columns.lock` falls back to `entity.subscribers.columns`, never to `entity.subscribers`. So column rules don't inherit from the entity's `$p`: define them under `columns`.
- `aclCanResource(operation, resource)`: shorthand for `aclCan(operation, 'entity.' + resource)`. Not a global property: import it from `src/acl`.
- `aclCanResourceColumn(operation, resource, column, resourceObject?, user?)`: checks `entity.<resource>.columns.<column>`. Available as `$aclColumn`.

Templates and Options API code use `$aclCan` / `$aclColumn`; `<script setup>` and plain JS import the functions from `src/acl`; store actions use `this.$aclCan` (the store copy).

Use these helpers to hide/show UI elements rather than duplicating permission checks.

## Examples

Component template gating example:

```html
<q-btn
    v-if="$aclCan('create', 'entity.subscribers')"
    :label="$t('Add Subscriber')"
/>
```

Component code gating example:

```js
// inside component script
if (this.$aclCan('update', 'entity.subscribers', subscriber, this.user)) {
    // show edit UI or proceed
}

// a single column of a resource
if (this.$aclColumn('update', 'subscribers', 'lock')) {
    // ...
}
```

## License Handling in Carrier/PRO vs CE Platforms

### Context

On Carrier/PRO platforms, licenses control access to specific features and pages. The same logic is enforced in the backend: when a user with an expired license attempts to perform an action that requires an active license, the endpoint returns a **"license expired"** error.

On CE platforms, the license concept should be ignored.

### Current Implementation

License handling is currently implemented in several layers:

1. **Route-level handling (meta.licenses)**

   * At the route level, licenses are defined via `meta.licenses`.
   * In `MainLayout` and `AuiDetailsPage`, a watcher uses the `user/hasLicenses` getter (`hasLicenses(route.meta.licenses)`, true when every listed license is active) to decide whether to show the menu of that page.
   * If it returns `false`, the app displays a banner with the message:
     > *"Please contact your Account Manager to activate this feature."*
   * On CE platforms, this check always returns `true`, effectively disabling license restrictions in the frontend.

2. **License issue banner in MainLayout**

   * `MainLayout` also shows a banner when the license check reports an issue.
   * This happens when `this.platformInfo?.license_meta?.check` is not equal to `'ok'`.
   * On CE platforms, this banner is never displayed.

## Grafana pages

The Monitoring & Statistics routes embed Grafana and use extra route meta. See [Grafana Dashboards](grafana.md).
