# Architecture Overview

Table of Contents

- [High-Level Architecture](#high-level-architecture)
- [Application Layers](#application-layers)
- [Core Components](#core-components)
- [Data Flow](#data-flow)
- [State Management](#state-management)
- [Legacy Integration](#legacy-integration)

## High-Level Architecture

The NGCP Admin UI is a Vue 3 + Quasar 2 application that gradually replaces the legacy Perl-based ngcp-panel. It talks only to the NGCP REST API (v1 and the NestJS v2). Pages that are not migrated yet are embedded from ngcp-panel in an iframe.

The application consists of several layers:

1. *UI Layer*: Vue components built with Quasar
2. *Data Layer*: the API module (`src/api/ngcpAPI.js`) and the Vuex store modules
3. *Business Logic Layer*: helpers, composables and (older) mixins with shared logic
4. *Legacy Integration Layer*: proxy components that embed legacy pages

## Application Layers

### UI Layer

- *Component-Based Design*: reusable `Aui*` components with clear interfaces (see [COMPONENTS.md](COMPONENTS.md))
- *Consistent Styling*: Quasar components with custom styling
- *Internationalization*: all text goes through vue-i18n (`$t('English text')`)
- *Responsive Layout*: adapts to different screen sizes

Key UI component categories:

- *Page Components*: route components (`src/pages`)
- *AUI Components*: reusable UI building blocks (`src/components`)
- *Layout Components*: the application frame (`src/layouts`)

New components use `<script setup>`; most existing ones still use the Options API with mixins. See [composition-api.md](composition-api.md).

### Data Layer

See [DATA-LAYER.md](DATA-LAYER.md) for details.

- *Centralized API Module*: all REST calls go through `src/api/ngcpAPI.js`, which also normalises v1 and v2 list responses into one shape
- *Vuex Store Modules*: one module per domain in `src/store/<module>/`
- *Store Generators*: the `SelectLazy` generator creates the store code behind `AuiSelectLazy` dropdowns
- *Error Handling*: standardized error handling and notifications

### Business Logic Layer

- *Helpers*: plain functions in `src/helpers`
- *Composables*: `src/composables/use*.js`, the only place `<script setup>` code reaches the store from (see [composition-api.md](composition-api.md))
- *Mixins*: shared Options API behaviour in `src/mixins`, being replaced by composables

### Legacy Integration Layer

See [proxy-component.md](proxy-component.md) for details.

- *Proxy Components*: embed legacy pages within iframes
- *History Management*: keep navigation between old and new pages consistent

## Core Components

### AUI Component Library

- `AuiDataTable`: data grid with server-side pagination, search and CRUD actions
- `AuiSelectLazy`: select that loads its options page by page from a SelectLazy store generator
- `AuiBaseForm`, `AuiBaseAddPage`, `AuiBaseEditContext`: the form and create/edit page wrappers
- `AuiDataContext` and `useDataContext`: load the resource of a context (detail) page into the `page` store module

### Routing System

`src/router/routes.js` assembles the per-module routes from `src/router/module-routes/*.js`. See [routing-and-access-control.md](routing-and-access-control.md).

- *Route Structure*: a hierarchy of pages, linked by `meta.parentPath` for menus and breadcrumbs
- *Route Guards*: a global `beforeEach` in `src/boot/acl.js` sends the user to the 403 page when `store.$routeMeta.$isRouteAccessible(to, user)` fails
- *Route Metadata*: permissions, licenses, platform requirements, label, icon

### API Services

- *Resource-Based API*: paths are built from the resource name and id
- *Authentication*: the JWT from login is added to every request; a 401 (or a 403 "invalid user") logs the user out. There is no token refresh
- *Error Normalization*: consistent error messages (`handleRequestError`)
- *Request Cancellation*: cancel tokens for in-flight requests

## Data Flow

### Component Initialization Flow

1. Component mounts
2. Component dispatches a Vuex action (through a composable in `<script setup>`)
3. Action calls the API module
4. API returns data
5. Store updates state
6. Component reactively renders updated data

### CRUD Operation Flow

1. User triggers an action (create/edit/delete)
2. Component dispatches a store action (some older components call the API directly)
3. API performs the operation
4. Store updates local state if needed
5. UI updates to reflect changes
6. Success/error notification shown

### Proxy Component Flow

1. Vue Router navigates to the proxy component
2. Proxy component loads the legacy URL in an iframe
3. Legacy page loads and communicates via postMessage
4. Navigation events are synchronized between the new and old UI

## State Management

### Vuex Store Structure

```text
src/store/
├── index.js            # store factory: registers the modules, the generators and the error decorator
├── storeGenerator.js   # store generator registry
├── sgSelectLazy.js     # the SelectLazy generator
├── selectLazy/         # shared SelectLazy configurations
├── subscribers/        # one directory per domain module:
│   ├── index.js        #   state, getters, mutations, actions
│   └── actions.js ...
└── ...
```

`src/store/index.js` wraps every action with `storeExceptionsDecorator` (error notification, then re-throw).

### Store Generators

`SelectLazy` is the only generator type: a module lists its dropdown sources in `generatorConfig.SelectLazy`, and the generator adds the action, mutation, getter and state each one needs. See [DATA-LAYER.md](DATA-LAYER.md#vuex-store-and-store-generators).

## Legacy Integration

### Proxy Component System

- URL Mapping: maps new routes to legacy URLs
- Session Handling: keeps a single session between old and new UI
- Navigation Synchronization: keeps back/forward working
- Migration Strategy: features move to native pages one at a time; new features get a native page
