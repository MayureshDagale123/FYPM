# Design Document — Frontend Enhancement

## Overview

This document describes the technical design for a comprehensive frontend enhancement of the FYP Management System. The goal is to elevate the existing functional-but-plain React/Tailwind UI into a polished, modern product with a unified design system, smooth Framer Motion animations, a high-quality dark/light mode, and a reusable component library — all without breaking any existing functionality.

The enhancement is purely frontend. No backend API changes are required. All existing RTK Query slices, Redux state, Socket.io hooks, and routing remain intact; only the visual layer and component structure change.

### Key Design Decisions

1. **Extend Tailwind config rather than replace it.** Custom tokens (colors, shadows, radii) are added to `tailwind.config.js` so every page can use them as utility classes. No CSS-in-JS or separate token files are introduced.
2. **Centralise reusable components in `frontend/src/components/ui/`.** This keeps the existing `components/` directory structure while adding a clear `ui/` sub-namespace for the design system primitives.
3. **Wrap `<Routes>` with Framer Motion `AnimatePresence` in `App.jsx`.** Each page component gets a thin `<PageTransition>` wrapper so route transitions work without touching individual page files.
4. **Layouts are enhanced in-place.** `AdminLayout`, `StudentLayout`, and `TeacherLayout` are updated rather than replaced, preserving all existing nav items, auth guards, and socket logic.
5. **Property-based testing uses Vitest + fast-check.** These are the natural choices for a Vite/React project. Tests live in `frontend/src/__tests__/`.

---

## Architecture

### Directory Structure (after enhancement)

```
frontend/src/
├── components/
│   ├── ErrorBoundary.jsx          (existing — unchanged)
│   └── ui/                        (NEW — design system primitives)
│       ├── Button.jsx
│       ├── Input.jsx
│       ├── Card.jsx
│       ├── Badge.jsx
│       ├── Skeleton.jsx
│       ├── PageHeader.jsx
│       ├── Modal.jsx
│       └── PageTransition.jsx
├── layouts/
│   ├── AdminLayout.jsx            (enhanced in-place)
│   ├── StudentLayout.jsx          (enhanced in-place)
│   └── TeacherLayout.jsx          (enhanced in-place)
├── pages/                         (all pages enhanced in-place)
├── hooks/
│   ├── useAuth.js                 (unchanged)
│   ├── useSocket.js               (unchanged)
│   └── useTheme.js                (unchanged — already correct)
├── features/                      (unchanged)
├── app/                           (unchanged)
├── utils/                         (unchanged)
├── index.css                      (shimmer keyframe added)
└── __tests__/
    ├── designTokens.test.js
    ├── components.test.jsx
    └── animations.test.js
```

### Data Flow (unchanged)

```
Redux Store (auth, RTK Query caches)
        │
        ▼
Layout (AdminLayout / StudentLayout / TeacherLayout)
  ├── Sidebar  ←── useSelector(auth.user), unreadCount
  ├── Topbar   ←── useTheme(), unreadCount, location
  └── <Outlet>
        │
        ▼
     Page Component
       ├── RTK Query hook (data, isLoading, isError)
       └── UI Components (Button, Card, Skeleton, Badge…)
```

### Animation Architecture

Framer Motion is used at three levels:

| Level | Mechanism | Where |
|---|---|---|
| Route transitions | `AnimatePresence` + `PageTransition` wrapper | `App.jsx` |
| List stagger | `motion.ul` with `staggerChildren` | Per-page list containers |
| Element entry | `motion.div` with `fadeInUp` variant | Cards, modals, stat cards |

All animation variants are defined in a single `frontend/src/utils/animations.js` file so durations are centralised and auditable.

---

## Components and Interfaces

### Design System Primitives (`frontend/src/components/ui/`)

#### Button

```jsx
<Button
  variant="primary" | "secondary" | "danger" | "ghost" | "icon"
  size="sm" | "md" | "lg"
  disabled={bool}
  loading={bool}
  onClick={fn}
  aria-label="..."   // required for icon variant
>
  {children}
</Button>
```

Variant → class mapping:

| Variant | Light classes | Dark classes |
|---|---|---|
| primary | `bg-brand-600 text-white hover:bg-brand-700` | same (brand adapts per role) |
| secondary | `bg-white border border-gray-300 text-gray-700 hover:bg-gray-50` | `dark:bg-gray-800 dark:border-gray-600 dark:text-gray-200` |
| danger | `bg-red-600 text-white hover:bg-red-700` | same |
| ghost | `text-gray-600 hover:bg-gray-100` | `dark:text-gray-300 dark:hover:bg-gray-700` |
| icon | `p-2 rounded-lg text-gray-600 hover:bg-gray-100` | `dark:text-gray-300 dark:hover:bg-gray-700` |

When `loading=true`: spinner replaces or precedes children; button is disabled.
When `disabled=true`: `opacity-50 cursor-not-allowed pointer-events-none`.

#### Input

```jsx
<Input
  label="Email"
  type="email" | "text" | "password" | "number" | "tel"
  value={string}
  onChange={fn}
  error="Error message"   // renders red helper text + red border
  placeholder="..."
  disabled={bool}
  required={bool}
/>
```

Focus ring: `focus:ring-2 focus:ring-brand-500 focus:border-brand-500` with `transition-colors duration-150`.

#### Card

```jsx
<Card
  elevation="flat" | "raised" | "floating"
  padding="sm" | "md" | "lg"
  className="..."
>
  {children}
</Card>
```

Elevation → shadow token mapping: `shadow-flat`, `shadow-raised`, `shadow-floating` (defined in Tailwind config).

#### Badge / StatusBadge

```jsx
<Badge variant="blue" | "green" | "yellow" | "red" | "purple" | "teal" | "gray">
  {children}
</Badge>

<StatusBadge status="active" | "forming" | "pending" | "approved" | "rejected" | "completed" | "in_progress" />
```

StatusBadge maps status strings to Badge variants automatically.

#### Skeleton

```jsx
<Skeleton width="w-full" | "w-32" | ... height="h-4" | "h-24" | ... rounded="rounded-lg" | ... />
<Skeleton.Card />   // preset matching a stat card shape
<Skeleton.Row />    // preset matching a table row shape
<Skeleton.Text lines={3} />  // preset for text blocks
```

All Skeleton variants use the `animate-shimmer` class (defined in `index.css`).

#### PageHeader

```jsx
<PageHeader title="Dashboard" subtitle="Welcome back" action={<Button>...</Button>} />
```

#### Modal

```jsx
<Modal isOpen={bool} onClose={fn} title="..." size="sm" | "md" | "lg">
  {children}
</Modal>
```

Implements focus trapping via a `useFocusTrap` hook. Restores focus to the trigger element on close. Uses `AnimatePresence` for scale-in/scale-out animation.

#### PageTransition

```jsx
<PageTransition>
  {children}
</PageTransition>
```

Wraps page content with `motion.div` using `fadeInUp` variant. Used inside `App.jsx` around each route's element.

### Layout Components

#### Sidebar (enhanced)

New features over current implementation:
- Gradient wordmark at top using role brand color
- Active nav item: filled pill with role primary color + white text (already partially done; made consistent)
- Hover transition: `transition-colors duration-150`
- User avatar section above logout: initials circle + name + role badge
- Unread notification badge: `animate-pulse` ring on the badge dot
- Mobile: Framer Motion `AnimatePresence` slide-in/out replacing the current CSS-only overlay

#### Topbar (enhanced)

New features:
- Breadcrumb derived from `useLocation()` + nav items label lookup
- Notification badge with `motion.span` scale-pulse when count transitions 0→N
- Frosted-glass style: `backdrop-blur-sm bg-white/80 dark:bg-gray-900/80` with bottom border
- Sun/moon icon swap (already in StudentLayout; made consistent across all three layouts)

---

## Data Models

No new data models are introduced. The enhancement consumes existing API response shapes.

### Animation Variant Definitions (`frontend/src/utils/animations.js`)

```js
export const fadeInUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  exit:    { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

export const staggerContainer = {
  animate: { transition: { staggerChildren: 0.06 } },
};

export const staggerItem = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25 } },
};

export const scaleIn = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.25 } },
  exit:    { opacity: 0, scale: 0.95, transition: { duration: 0.2 } },
};

export const slideInLeft = {
  initial: { x: '-100%' },
  animate: { x: 0, transition: { duration: 0.25, ease: 'easeOut' } },
  exit:    { x: '-100%', transition: { duration: 0.2, ease: 'easeIn' } },
};

export const pressEffect = {
  whileTap: { scale: 0.95 },
};
```

All durations are ≤ 0.6 s (600 ms).

### Design Token Schema (`tailwind.config.js` extension)

```js
theme: {
  extend: {
    colors: {
      brand: {
        50: '...', 100: '...', ..., 900: '...',
        // Resolved per-role via CSS custom properties or separate config
      },
      surface: { DEFAULT: '#ffffff', dark: '#1f2937' },
      // Role-specific palettes
      admin:   { DEFAULT: '#3b82f6', ... },   // blue-500
      student: { DEFAULT: '#6366f1', ... },   // indigo-500
      teacher: { DEFAULT: '#14b8a6', ... },   // teal-500
    },
    boxShadow: {
      flat:     '0 0 0 1px rgba(0,0,0,0.05)',
      raised:   '0 1px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.06)',
      floating: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)',
    },
    borderRadius: {
      sm: '0.25rem',
      md: '0.375rem',
      lg: '0.5rem',
      xl: '0.75rem',
    },
    keyframes: {
      shimmer: {
        '0%':   { backgroundPosition: '-200% 0' },
        '100%': { backgroundPosition: '200% 0' },
      },
      scalePulse: {
        '0%, 100%': { transform: 'scale(1)' },
        '50%':      { transform: 'scale(1.2)' },
      },
    },
    animation: {
      shimmer:    'shimmer 1.5s infinite linear',
      scalePulse: 'scalePulse 0.4s ease-in-out',
    },
  },
}
```

### Role Brand Color Resolution

Each layout passes a `role` context value. The Sidebar and Topbar read this to apply the correct brand color class. A `useRoleColor()` hook returns the Tailwind color prefix (`blue`, `indigo`, `teal`) based on `user.role`.

```js
// frontend/src/hooks/useRoleColor.js
export function useRoleColor() {
  const { user } = useAuth();
  const map = { admin: 'blue', student: 'indigo', teacher: 'teal' };
  return map[user?.role] ?? 'indigo';
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Property-based testing is applicable here because the design system contains pure functions (color contrast computation, animation variant construction, component rendering logic) whose correctness should hold across a wide range of inputs. The testing library chosen is **fast-check** (the standard PBT library for JavaScript/TypeScript), run via **Vitest**.

### Property 1: WCAG AA contrast ratio for all palette pairs

*For any* text/background color pair drawn from the design token palette (light or dark mode), the computed WCAG contrast ratio SHALL be ≥ 4.5:1 for normal-size text and ≥ 3:1 for large text.

**Validates: Requirements 1.2, 14.3**

### Property 2: Theme persistence round-trip

*For any* theme value in `{ "dark", "light" }`, calling `useTheme`'s initialiser after writing that value to `localStorage["theme"]` SHALL return the same theme value.

**Validates: Requirements 2.1**

### Property 3: Auth form inline validation

*For any* combination of empty or whitespace-only required fields submitted on the Login, Register, or ForgotPassword form, the rendered output SHALL contain at least one inline error message element.

**Validates: Requirements 3.5, 11.2**

### Property 4: Sidebar active nav item styling

*For any* nav item in the sidebar nav items array, when that item's `to` path matches the current location, the rendered nav link SHALL include the role-branded active background class and SHALL NOT include the inactive hover class.

**Validates: Requirements 4.2**

### Property 5: Notification badge visibility

*For any* unread notification count N, if N > 0 the notification badge SHALL be rendered with the text representation of N (capped at "9+"); if N = 0 the badge SHALL NOT be rendered.

**Validates: Requirements 4.7, 5.2**

### Property 6: Topbar breadcrumb label

*For any* route path in the application's nav items list, the Topbar SHALL render a breadcrumb or title element whose text content matches the label associated with that route.

**Validates: Requirements 5.1**

### Property 7: StatCard renders all required fields

*For any* stat card data object `{ label, value, icon }`, the rendered `StatCard` component SHALL contain a non-empty label text node, a numeric value text node, and an icon element.

**Validates: Requirements 6.2**

### Property 8: List stagger delay proportional to index

*For any* list of N items rendered with the stagger animation container, the `transition.delay` of the i-th item's `motion` props SHALL equal `i * 0.04` seconds (40 ms per item).

**Validates: Requirements 7.2**

### Property 9: Button variant class mapping

*For any* variant string in `{ "primary", "secondary", "danger", "ghost", "icon" }`, the rendered `Button` component SHALL include the variant-specific CSS class(es) defined in the Button variant map and SHALL NOT include classes from other variants.

**Validates: Requirements 8.1**

### Property 10: Card elevation shadow class

*For any* elevation value in `{ "flat", "raised", "floating" }`, the rendered `Card` component SHALL include the corresponding Tailwind shadow utility class (`shadow-flat`, `shadow-raised`, or `shadow-floating`).

**Validates: Requirements 8.3**

### Property 11: StatusBadge color class coverage

*For any* status string in the known status set `{ "active", "forming", "pending", "approved", "rejected", "completed", "in_progress" }`, the rendered `StatusBadge` SHALL include a non-empty color class and SHALL NOT render with the default unstyled appearance.

**Validates: Requirements 8.4**

### Property 12: Disabled component styling

*For any* reusable UI component (Button, Input) that accepts a `disabled` prop, when `disabled={true}` is passed, the rendered output SHALL include an opacity-reduction class (`opacity-50` or `opacity-60`) and a `cursor-not-allowed` class.

**Validates: Requirements 8.7**

### Property 13: Notification card required fields

*For any* notification object `{ title, message, createdAt, isRead }`, the rendered notification list item SHALL contain the title text, message text, and a formatted timestamp string.

**Validates: Requirements 9.1**

### Property 14: Unread notification accent border

*For any* notification with `isRead = false`, the rendered list item SHALL include the left accent border class. *For any* notification with `isRead = true`, the rendered list item SHALL NOT include the left accent border class.

**Validates: Requirements 9.2**

### Property 15: Chat message alignment

*For any* message object, if `senderId` matches the current user's ID the rendered bubble container SHALL have a `justify-end` class; otherwise it SHALL have a `justify-start` class.

**Validates: Requirements 10.1**

### Property 16: Chat message timestamp format

*For any* message with a valid ISO 8601 `createdAt` string, the rendered timestamp element SHALL be a non-empty string (relative or absolute time format).

**Validates: Requirements 10.4**

### Property 17: Sender avatar initials

*For any* received message where `senderId.name` is a non-empty string, the rendered avatar element SHALL contain the first character of that name (uppercased).

**Validates: Requirements 10.5**

### Property 18: Mobile nav active color

*For any* active route path in the mobile bottom nav, the corresponding nav item SHALL include the role-branded active color class and SHALL NOT include the inactive color class.

**Validates: Requirements 13.2**

### Property 19: Touch target minimum size

*For any* interactive element (Button, mobile nav item) rendered by the component library, its computed minimum height and width SHALL be ≥ 44px (enforced via `min-h-[44px] min-w-[44px]` or equivalent padding).

**Validates: Requirements 13.6**

### Property 20: Icon-only button aria-label

*For any* Button rendered with `variant="icon"`, the rendered element SHALL have a non-empty `aria-label` attribute.

**Validates: Requirements 14.2**

### Property 21: Input label association

*For any* Input component rendered with a non-empty `label` prop, the rendered output SHALL contain a `<label>` element whose `htmlFor` attribute matches the input's `id`.

**Validates: Requirements 14.4**

### Property 22: Loading state renders skeleton or spinner

*For any* page-level component that accepts an `isLoading` prop, when `isLoading={true}` is passed, the rendered output SHALL contain either a Skeleton element or a spinner element, and SHALL NOT render the primary content.

**Validates: Requirements 15.1**

### Property 23: Error state renders message and retry

*For any* page-level component that accepts an `isError` prop, when `isError={true}` is passed, the rendered output SHALL contain an error message text node and a retry button element.

**Validates: Requirements 15.3**

### Property 24: Animation duration ceiling

*For any* animation variant object exported from `frontend/src/utils/animations.js`, every `duration` value in `transition` objects SHALL be ≤ 0.6 (600 ms).

**Validates: Requirements 15.4**

---

## Error Handling

### API Error States

Every page that uses an RTK Query hook follows this pattern:

```jsx
const { data, isLoading, isError, refetch } = useSomeQuery();

if (isLoading) return <Skeleton.Card count={4} />;
if (isError)   return <ErrorState onRetry={refetch} />;
```

An `ErrorState` component (part of the UI library) renders a friendly message and a "Try again" Button with `variant="secondary"`.

### Form Validation Errors

Forms use local `errors` state populated on submit (and optionally on blur). The `Input` component renders the `error` prop as a `<p>` with `text-red-500 text-xs mt-1`. The field border turns red via `border-red-500 focus:ring-red-500`.

### Socket.io Disconnection

The existing `useSocket` hook already handles reconnection. The Chat page shows a "Reconnecting…" banner when `socket.connected === false`, using a `motion.div` slide-down from the top of the chat panel.

### Theme Initialisation

`useTheme` reads `localStorage["theme"]` synchronously in the initial state function, so there is no flash of unstyled content (FOUC). If `localStorage` is unavailable (private browsing), it falls back to `prefers-color-scheme`.

---

## Testing Strategy

### Dual Testing Approach

Both unit/example tests and property-based tests are used:

- **Unit/example tests** (Vitest + React Testing Library): verify specific rendering, loading states, error states, and integration points.
- **Property-based tests** (Vitest + fast-check): verify universal properties across generated inputs, covering the 24 properties defined above.

### Test Setup

```bash
# Install test dependencies (not yet in package.json)
npm install --save-dev vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom fast-check
```

`vite.config.js` test block:

```js
test: {
  environment: 'jsdom',
  globals: true,
  setupFiles: ['./src/__tests__/setup.js'],
}
```

### Property-Based Test Configuration

- Minimum **100 iterations** per property test (fast-check default is 100; set explicitly with `{ numRuns: 100 }`).
- Each property test is tagged with a comment referencing the design property:
  ```js
  // Feature: frontend-enhancement, Property 9: Button variant class mapping
  ```

### Unit Test Coverage Targets

| Area | Test type | Key scenarios |
|---|---|---|
| Button | Example | All 5 variants render; loading spinner; disabled state |
| Input | Example | Label association; error state; focus ring class |
| Card | Example | All 3 elevation levels; padding variants |
| StatusBadge | Example | All 7 known statuses |
| Skeleton | Example | Shimmer class present; preset shapes |
| Modal | Example | Focus trap; close restores focus; AnimatePresence |
| Sidebar | Example | Active link; unread badge; user avatar section |
| Topbar | Example | Breadcrumb; theme icon swap; notification badge |
| Auth pages | Example | Split layout desktop; card layout mobile; loading state |
| Chat | Example | Message alignment; typing indicator; avatar |
| Notifications | Example | Unread accent border; mark-all-read button |
| Dashboards | Example | Skeleton on loading; stat cards; charts present |

### Property-Based Test File Structure

```
frontend/src/__tests__/
├── setup.js                    # @testing-library/jest-dom matchers
├── designTokens.test.js        # Properties 1, 2, 24
├── components.test.jsx         # Properties 9–12, 19–23
├── notifications.test.jsx      # Properties 13, 14
├── chat.test.jsx               # Properties 15, 16, 17
├── layout.test.jsx             # Properties 4, 5, 6, 18
└── animations.test.js          # Properties 8, 24
```

### Example Property Test (Property 9 — Button variant)

```js
// Feature: frontend-enhancement, Property 9: Button variant class mapping
import { fc } from 'fast-check';
import { render } from '@testing-library/react';
import Button from '../components/ui/Button';

const VARIANTS = ['primary', 'secondary', 'danger', 'ghost', 'icon'];
const VARIANT_CLASSES = {
  primary:   'bg-brand-600',
  secondary: 'border-gray-300',
  danger:    'bg-red-600',
  ghost:     'hover:bg-gray-100',
  icon:      'rounded-lg',
};

test('Button variant class mapping', () => {
  fc.assert(
    fc.property(fc.constantFrom(...VARIANTS), (variant) => {
      const { container } = render(
        <Button variant={variant} aria-label="test">Click</Button>
      );
      const btn = container.querySelector('button');
      expect(btn.className).toContain(VARIANT_CLASSES[variant]);
    }),
    { numRuns: 100 }
  );
});
```

### Accessibility Testing

Full WCAG validation requires manual testing with assistive technologies. Automated checks cover:
- `aria-label` presence on icon-only buttons (Property 20)
- `<label>` association on Input components (Property 21)
- Contrast ratio computation for palette pairs (Property 1)

### Visual Regression

Not automated in this spec. Manual review in both light and dark modes is required before sign-off.
