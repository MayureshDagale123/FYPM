# Implementation Plan: Frontend Enhancement

## Overview

This plan converts the frontend enhancement design into incremental coding steps. Each task builds on the previous one, starting with the design foundation (tokens, animations, primitives), then layouts, then pages. All existing RTK Query slices, Redux state, Socket.io hooks, and routing remain untouched — only the visual layer changes.

The implementation language is **JavaScript (JSX)** matching the existing React + Vite project.

## Tasks

- [x] 1. Install test dependencies and configure Vitest
  - Add `vitest`, `@vitest/ui`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, and `fast-check` to `frontend/package.json` devDependencies
  - Add the `test` block to `frontend/vite.config.js`: `{ environment: 'jsdom', globals: true, setupFiles: ['./src/__tests__/setup.js'] }`
  - Create `frontend/src/__tests__/setup.js` that imports `@testing-library/jest-dom`
  - Add a `"test": "vitest --run"` script to `package.json`
  - _Requirements: 15.1, 15.2, 15.3_

- [x] 2. Extend Tailwind config with design tokens
  - Open `frontend/tailwind.config.js` and populate `theme.extend` with the full color palette: `brand`, `surface`, `admin` (blue-500), `student` (indigo-500), `teacher` (teal-500)
  - Add `boxShadow` tokens: `flat`, `raised`, `floating`
  - Add `borderRadius` tokens: `sm`, `md`, `lg`, `xl`
  - Add `keyframes` for `shimmer` (background-position sweep) and `scalePulse` (scale 1→1.2→1)
  - Add `animation` utilities: `shimmer` (1.5s infinite linear) and `scalePulse` (0.4s ease-in-out)
  - _Requirements: 1.1, 1.3, 1.4, 15.2_

  - [ ]* 2.1 Write property test for design token shadow classes
    - **Property 10: Card elevation shadow class**
    - **Validates: Requirements 1.3, 8.3**
    - Create `frontend/src/__tests__/designTokens.test.js`; use `fc.constantFrom('flat','raised','floating')` to assert each shadow token key exists in the Tailwind config extension

- [x] 3. Update `index.css` and create `utils/animations.js`
  - In `frontend/src/index.css`, add the `.animate-shimmer` utility layer rule: `background: linear-gradient(90deg, ...)` with `background-size: 200%` so the Tailwind `animate-shimmer` class produces the left-to-right sweep
  - Create `frontend/src/utils/animations.js` exporting: `fadeInUp`, `staggerContainer`, `staggerItem`, `scaleIn`, `slideInLeft`, `pressEffect` — all with durations ≤ 0.6 s as specified in the design
  - _Requirements: 7.1, 7.2, 7.3, 7.5, 15.2, 15.4_

  - [ ]* 3.1 Write property test for animation duration ceiling
    - **Property 24: Animation duration ceiling**
    - **Validates: Requirements 15.4**
    - In `frontend/src/__tests__/animations.test.js`, import all variants from `utils/animations.js` and use `fc.constantFrom(...variants)` to assert every `transition.duration` value is ≤ 0.6

  - [ ]* 3.2 Write property test for stagger delay proportionality
    - **Property 8: List stagger delay proportional to index**
    - **Validates: Requirements 7.2**
    - In `animations.test.js`, use `fc.integer({ min: 0, max: 20 })` to assert that `staggerItem` delay at index `i` equals `i * 0.04` when composed with `staggerContainer`

- [x] 4. Create `hooks/useRoleColor.js`
  - Create `frontend/src/hooks/useRoleColor.js` that calls `useAuth()` and returns the Tailwind color prefix string (`'blue'` for admin, `'indigo'` for student, `'teal'` for teacher, defaulting to `'indigo'`)
  - _Requirements: 1.1, 4.1, 4.2_

- [x] 5. Build UI primitive: `Button`
  - Create `frontend/src/components/ui/Button.jsx`
  - Implement five variants (`primary`, `secondary`, `danger`, `ghost`, `icon`) with the class mappings from the design
  - Implement `size` prop (`sm`, `md`, `lg`) controlling padding and text size
  - When `loading={true}`: render an inline spinner SVG and disable the button
  - When `disabled={true}`: apply `opacity-50 cursor-not-allowed pointer-events-none`
  - All interactive states use `transition-colors duration-150`
  - Enforce `min-h-[44px] min-w-[44px]` on `icon` variant for touch target compliance
  - `icon` variant requires `aria-label` prop (pass through to the `<button>` element)
  - _Requirements: 8.1, 8.7, 13.6, 14.1, 14.2_

  - [ ]* 5.1 Write property test for Button variant class mapping
    - **Property 9: Button variant class mapping**
    - **Validates: Requirements 8.1**
    - In `frontend/src/__tests__/components.test.jsx`, use `fc.constantFrom('primary','secondary','danger','ghost','icon')` to assert each variant renders its expected CSS class and does not include classes from other variants

  - [ ]* 5.2 Write property test for disabled component styling
    - **Property 12: Disabled component styling**
    - **Validates: Requirements 8.7**
    - Use `fc.boolean()` to assert that when `disabled={true}`, the rendered button includes `opacity-50` and `cursor-not-allowed`

  - [ ]* 5.3 Write property test for icon-only button aria-label
    - **Property 20: Icon-only button aria-label**
    - **Validates: Requirements 14.2**
    - Use `fc.string({ minLength: 1 })` to assert that a Button with `variant="icon"` and any non-empty `aria-label` string renders a `<button>` with that `aria-label` attribute present

  - [ ]* 5.4 Write property test for touch target minimum size
    - **Property 19: Touch target minimum size**
    - **Validates: Requirements 13.6**
    - Assert that the `icon` variant Button's rendered element includes `min-h-[44px]` and `min-w-[44px]` class strings

- [x] 6. Build UI primitive: `Input`
  - Create `frontend/src/components/ui/Input.jsx`
  - Render a wrapping `<div>`, a `<label>` with `htmlFor` tied to a generated or passed `id`, and an `<input>`
  - Normal state: `border-gray-300 dark:border-gray-600` with `focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-colors duration-150`
  - Error state (when `error` prop is non-empty): `border-red-500 focus:ring-red-500`; render `<p className="text-red-500 text-xs mt-1">{error}</p>`
  - `disabled` prop: `opacity-50 cursor-not-allowed`
  - _Requirements: 8.2, 8.7, 11.1, 11.2, 11.3, 14.1, 14.4_

  - [ ]* 6.1 Write property test for Input label association
    - **Property 21: Input label association**
    - **Validates: Requirements 14.4**
    - In `components.test.jsx`, use `fc.string({ minLength: 1 })` to assert that for any non-empty label string, the rendered `<label>` element's `htmlFor` matches the `<input>` element's `id`

- [x] 7. Build UI primitives: `Card`, `Badge`, `StatusBadge`
  - Create `frontend/src/components/ui/Card.jsx` with `elevation` prop (`flat`→`shadow-flat`, `raised`→`shadow-raised`, `floating`→`shadow-floating`) and `padding` prop (`sm`, `md`, `lg`)
  - Create `frontend/src/components/ui/Badge.jsx` with `variant` prop mapping to color classes (blue, green, yellow, red, purple, teal, gray)
  - Create `frontend/src/components/ui/Badge.jsx` also exporting `StatusBadge` that maps status strings (`active`, `forming`, `pending`, `approved`, `rejected`, `completed`, `in_progress`) to Badge variants automatically
  - _Requirements: 8.3, 8.4, 1.1_

  - [ ]* 7.1 Write property test for Card elevation shadow class
    - **Property 10: Card elevation shadow class**
    - **Validates: Requirements 8.3**
    - Use `fc.constantFrom('flat','raised','floating')` to assert each elevation value renders the corresponding `shadow-*` class

  - [ ]* 7.2 Write property test for StatusBadge color class coverage
    - **Property 11: StatusBadge color class coverage**
    - **Validates: Requirements 8.4**
    - Use `fc.constantFrom('active','forming','pending','approved','rejected','completed','in_progress')` to assert each status renders a non-empty color class and not the unstyled default

- [x] 8. Build UI primitives: `Skeleton`, `PageHeader`, `Modal`, `PageTransition`
  - Create `frontend/src/components/ui/Skeleton.jsx` with base component (configurable `width`, `height`, `rounded`) and presets: `Skeleton.Card`, `Skeleton.Row`, `Skeleton.Text` — all using `animate-shimmer` class
  - Create `frontend/src/components/ui/PageHeader.jsx` rendering `title`, optional `subtitle`, and optional `action` slot with consistent typography
  - Create `frontend/src/components/ui/Modal.jsx` using Framer Motion `AnimatePresence` + `scaleIn` variant; implement focus trapping via a `useFocusTrap` internal hook; restore focus to trigger on close; accept `isOpen`, `onClose`, `title`, `size` props
  - Create `frontend/src/components/ui/PageTransition.jsx` wrapping children in a `motion.div` with `fadeInUp` variant
  - _Requirements: 7.3, 7.4, 8.5, 8.6, 14.5, 15.1, 15.2_

- [x] 9. Checkpoint — verify UI primitives
  - Ensure all files in `frontend/src/components/ui/` are importable without errors
  - Run `npm run test` in `frontend/` and confirm all property tests written so far pass
  - _Requirements: 8.1–8.7_

- [x] 10. Wrap routes with `AnimatePresence` in `App.jsx`
  - In `frontend/src/App.jsx`, import `AnimatePresence` from `framer-motion` and `PageTransition` from `./components/ui/PageTransition`
  - Wrap the `<Routes>` block with `<AnimatePresence mode="wait">` so route transitions trigger `exit` animations
  - Wrap each top-level route element (Login, Register, ForgotPassword, AdminLayout, StudentLayout, TeacherLayout) with `<PageTransition>` so the fade-in-up plays on mount
  - _Requirements: 7.1_

- [x] 11. Enhance `AdminLayout`, `StudentLayout`, `TeacherLayout`
  - For all three layouts, replace the plain `ThemeToggle` / inline toggle with the `useTheme` hook (already used in Student/Teacher; add to Admin)
  - Add gradient wordmark at sidebar top using role brand color (blue/indigo/teal) — e.g., `bg-gradient-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent`
  - Add user avatar section above the logout button: initials circle + name + role badge using `Badge` component
  - Replace the CSS-only mobile sidebar overlay with Framer Motion `AnimatePresence` + `slideInLeft` variant (250ms in, 200ms out)
  - Add `animate-pulse` ring to the unread notification badge dot in the sidebar nav item
  - Update Topbar: add breadcrumb/page-title derived from `useLocation()` + nav items label lookup; wrap notification badge count in `motion.span` with `scalePulse` animation triggered when count transitions 0→N; apply frosted-glass style `backdrop-blur-sm bg-white/80 dark:bg-gray-900/80`
  - Ensure Topbar sun/moon icon is consistent across all three layouts (Admin currently uses a local `ThemeToggle` component — replace with `useTheme` hook)
  - _Requirements: 2.2, 2.6, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3, 5.5, 13.1, 13.2, 13.3_

  - [ ]* 11.1 Write property test for sidebar active nav item styling
    - **Property 4: Sidebar active nav item styling**
    - **Validates: Requirements 4.2**
    - In `frontend/src/__tests__/layout.test.jsx`, use `fc.constantFrom(...navItemPaths)` to assert that when a nav item's `to` path matches the mocked location, the rendered link includes the role-branded active background class and does not include the inactive hover class

  - [ ]* 11.2 Write property test for notification badge visibility
    - **Property 5: Notification badge visibility**
    - **Validates: Requirements 4.7, 5.2**
    - Use `fc.integer({ min: 0, max: 50 })` to assert: if count > 0 the badge renders with the capped text; if count = 0 the badge is not rendered

  - [ ]* 11.3 Write property test for topbar breadcrumb label
    - **Property 6: Topbar breadcrumb label**
    - **Validates: Requirements 5.1**
    - Use `fc.constantFrom(...navItemPaths)` to assert the Topbar renders a text element matching the label associated with the mocked route path

  - [ ]* 11.4 Write property test for mobile nav active color
    - **Property 18: Mobile nav active color**
    - **Validates: Requirements 13.2**
    - Use `fc.constantFrom(...mobileNavPaths)` to assert the active mobile nav item includes the role-branded active color class and not the inactive color class

- [x] 12. Enhance Auth pages — Login, Register, ForgotPassword
  - Refactor `frontend/src/pages/Auth/Login.jsx`:
    - Add split-panel layout on desktop (`md:grid md:grid-cols-2`): left panel is a branded gradient with system name "FYP Management System" and tagline; right panel contains the form
    - Collapse to single centered card on mobile (below `md`)
    - Wrap form card with `motion.div` using `fadeInUp` variant (400–600ms)
    - Add local `errors` state; validate on submit that email and password are non-empty; render inline error `<p>` below each invalid field with a shake animation class
    - Replace raw `<input>` and `<button>` elements with `Input` and `Button` components from the UI library
    - Show spinner inside submit `Button` when `isLoading` is true via `loading={isLoading}` prop
  - Apply the same split-panel, animation, inline validation, and component-swap treatment to `Register.jsx` and `ForgotPassword.jsx`
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 11.1, 11.2, 11.4_

  - [ ]* 12.1 Write property test for auth form inline validation
    - **Property 3: Auth form inline validation**
    - **Validates: Requirements 3.5, 11.2**
    - In `frontend/src/__tests__/components.test.jsx`, use `fc.record({ email: fc.constant(''), password: fc.constant('') })` and similar empty/whitespace arbitraries to assert that submitting with empty required fields renders at least one inline error `<p>` element

- [x] 13. Enhance Admin Dashboard
  - Refactor `frontend/src/pages/Admin/Dashboard.jsx`:
    - Replace the inline `StatCard` function with a proper `StatCard` component accepting `label`, `value`, `icon`, and `color` props; add an icon element and a gradient/accent border using design tokens
    - Wrap the stat cards grid in a `motion.div` with `staggerContainer` variant and each card in `motion.div` with `staggerItem` variant (60–80ms stagger)
    - Replace the loading `animate-pulse` divs with `<Skeleton.Card />` components
    - Add `isError` / `refetch` handling: when `isError` is true render an `ErrorState` component with a "Try again" `Button`
    - Apply `pressEffect` (`whileTap: { scale: 0.95 }`) to the quick-action buttons at the bottom
    - Wrap the bar chart container in a `motion.div` with `fadeInUp` variant
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.8, 7.2, 7.5, 15.1, 15.3_

  - [ ]* 13.1 Write property test for StatCard required fields
    - **Property 7: StatCard renders all required fields**
    - **Validates: Requirements 6.2**
    - In `components.test.jsx`, use `fc.record({ label: fc.string({ minLength: 1 }), value: fc.integer(), icon: fc.constant(MockIcon) })` to assert the rendered StatCard contains a non-empty label text node, a numeric value text node, and an icon element

- [x] 14. Enhance Student Dashboard
  - Refactor `frontend/src/pages/Student/Dashboard.jsx`:
    - Replace the loading spinner with `<Skeleton.Card count={2} />` placeholders
    - Wrap the group info and project info cards in `motion.div` with `staggerItem` variant inside a `staggerContainer`
    - Replace the inline `StatusBadge` function with the shared `StatusBadge` from `components/ui/Badge.jsx`
    - Add `isError` / `refetch` handling for `useGetMyGroupQuery`
    - Apply `fadeInUp` to the attendance donut chart card on mount
    - Apply `pressEffect` to the "Go to Group Formation" and "Submit a project proposal" buttons
  - _Requirements: 6.1, 6.2, 6.3, 6.6, 6.8, 7.2, 7.5, 15.1, 15.3_

- [x] 15. Enhance Teacher Dashboard
  - Refactor `frontend/src/pages/Teacher/Dashboard.jsx`:
    - Replace the loading spinner with `<Skeleton.Card count={4} />` for stat cards
    - Wrap stat cards in `staggerContainer` + `staggerItem` motion wrappers (60–80ms stagger)
    - Replace the inline `StatusBadge` function with the shared `StatusBadge` from `components/ui/Badge.jsx`
    - Add `isError` / `refetch` handling for `useGetTeacherGroupsQuery`
    - Wrap the assigned groups list items in `motion.li` with `staggerItem` variant
    - Apply `pressEffect` to the "View all" navigation button
  - _Requirements: 6.1, 6.2, 6.3, 6.7, 6.8, 7.2, 7.5, 15.1, 15.3_

- [x] 16. Checkpoint — verify dashboards and layouts
  - Run `npm run test` in `frontend/` and confirm all tests pass
  - Visually verify (in browser) that stat card stagger, skeleton loading, and sidebar animations work in both light and dark modes
  - _Requirements: 6.1–6.8, 4.1–4.7, 5.1–5.5_

- [x] 17. Enhance Notifications pages (Admin, Student, Teacher)
  - Refactor all three Notifications pages (`Admin/Notifications.jsx`, `Student/Notifications.jsx`, `Teacher/Notifications.jsx`):
    - Replace the loading spinner with `<Skeleton.Row />` repeated 5 times
    - Wrap the `<ul>` in `motion.ul` with `staggerContainer` and each `<li>` in `motion.li` with `staggerItem` (40ms stagger)
    - Add a left accent border class (`border-l-4 border-{role}-500`) to unread notification items; remove it (via conditional class) for read items — this satisfies the "fade out" requirement via CSS transition on the border-color
    - Replace the "Mark All Read" raw `<button>` with `Button` component (`variant="secondary"`)
    - Add `isError` / `refetch` handling
    - Use `PageHeader` component for the page title section
  - _Requirements: 9.1, 9.2, 9.3, 9.5, 15.1, 15.3_

  - [ ]* 17.1 Write property test for notification card required fields
    - **Property 13: Notification card required fields**
    - **Validates: Requirements 9.1**
    - In `frontend/src/__tests__/notifications.test.jsx`, use `fc.record({ title: fc.string({ minLength: 1 }), message: fc.string({ minLength: 1 }), createdAt: fc.date().map(d => d.toISOString()), isRead: fc.boolean() })` to assert the rendered notification item contains title text, message text, and a formatted timestamp string

  - [ ]* 17.2 Write property test for unread notification accent border
    - **Property 14: Unread notification accent border**
    - **Validates: Requirements 9.2**
    - Use `fc.boolean()` for `isRead` to assert: when `isRead=false` the list item includes the left accent border class; when `isRead=true` it does not

- [x] 18. Enhance Chat pages (Student and Teacher)
  - Refactor `frontend/src/pages/Student/Chat.jsx` and `frontend/src/pages/Teacher/Chat.jsx`:
    - Wrap each incoming message bubble in `motion.div` with `fadeInUp` variant (200ms ease-out) so new messages animate in
    - Add sender initials avatar next to received messages: a small circle with the first character of `senderId.name` uppercased
    - Add a typing indicator component (three animated dots using CSS `animate-pulse` or a Framer Motion keyframe) — show when a `typing` socket event is received for the current group; hide after 2 s of no typing events
    - Replace the raw `<input>` send field with the `Input` component
    - Replace the send `<button>` with `Button` component (`variant="icon"`, `aria-label="Send message"`)
    - Add a "Reconnecting…" `motion.div` slide-down banner when `socket.connected === false`
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 14.2_

  - [ ]* 18.1 Write property test for chat message alignment
    - **Property 15: Chat message alignment**
    - **Validates: Requirements 10.1**
    - In `frontend/src/__tests__/chat.test.jsx`, use `fc.record({ senderId: fc.record({ _id: fc.string() }), content: fc.string({ minLength: 1 }) })` with a mocked current user ID to assert: when `senderId._id` matches the current user the bubble container has `justify-end`; otherwise `justify-start`

  - [ ]* 18.2 Write property test for chat message timestamp format
    - **Property 16: Chat message timestamp format**
    - **Validates: Requirements 10.4**
    - Use `fc.date({ min: new Date('2020-01-01') })` to assert that for any valid ISO 8601 `createdAt` date, the rendered timestamp element is a non-empty string

  - [ ]* 18.3 Write property test for sender avatar initials
    - **Property 17: Sender avatar initials**
    - **Validates: Requirements 10.5**
    - Use `fc.string({ minLength: 1 })` for `senderId.name` to assert the rendered avatar element contains the first character of that name uppercased

- [x] 19. Enhance Admin feature pages: Groups, GroupRequests, Students, Teachers, SupervisorAssign, ProjectRequests
  - For each page in `frontend/src/pages/Admin/`:
    - Replace loading spinners with `<Skeleton.Row />` repeated to match the expected row count
    - Wrap table/list containers in `motion.div` with `staggerContainer`; wrap each row/card in `motion.div` with `staggerItem` (40ms stagger)
    - Replace inline status badge spans with `<StatusBadge>` from the UI library
    - Add empty-state: icon + descriptive message when the data array is empty
    - Add `isError` / `refetch` handling with an `ErrorState` component
    - Replace action `<button>` elements with `Button` component using appropriate variants
    - Ensure tables are wrapped in `overflow-x-auto` for horizontal scroll on mobile
    - Use `PageHeader` for page titles
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 15.1, 15.3, 8.1_

- [x] 20. Enhance Student feature pages: JoinRequests, GroupDetail, ProjectProposal, Files, Feedback, DailyDiary
  - For each page in `frontend/src/pages/Student/`:
    - Replace loading spinners with appropriate `Skeleton` presets
    - Wrap list/card containers with `staggerContainer` + `staggerItem` motion wrappers
    - Replace inline status badge spans with `<StatusBadge>`
    - Replace raw `<input>`, `<textarea>`, `<select>` elements in forms with `Input` component; add inline validation errors
    - Replace raw `<button>` elements with `Button` component
    - Add empty-state and `isError` / `refetch` handling
    - Use `PageHeader` for page titles
    - Ensure single-column reflow on mobile
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 12.1, 12.2, 12.4, 13.4, 15.1, 15.3_

- [x] 21. Enhance Teacher feature pages: Groups, ProjectProposals, Attendance, Feedback, Files, DailyDiary
  - For each page in `frontend/src/pages/Teacher/`:
    - Replace loading spinners with appropriate `Skeleton` presets
    - Wrap list/card containers with `staggerContainer` + `staggerItem` motion wrappers
    - Replace inline status badge spans with `<StatusBadge>`
    - Replace raw form elements with `Input` and `Button` components; add inline validation
    - Add empty-state and `isError` / `refetch` handling
    - Use `PageHeader` for page titles
    - Ensure tables use `overflow-x-auto` for mobile horizontal scroll
  - _Requirements: 11.1, 11.2, 12.1, 12.2, 12.3, 12.4, 12.5, 13.4, 15.1, 15.3_

- [x] 22. Checkpoint — verify all feature pages
  - Run `npm run test` in `frontend/` and confirm all tests pass
  - _Requirements: 8.1–8.7, 9.1–9.5, 10.1–10.6, 11.1–11.6, 12.1–12.6_

- [x] 23. Write remaining property-based tests
  - [x] 23.1 Write property test for WCAG AA contrast ratio
    - **Property 1: WCAG AA contrast ratio for all palette pairs**
    - **Validates: Requirements 1.2, 14.3**
    - In `frontend/src/__tests__/designTokens.test.js`, implement a `contrastRatio(hex1, hex2)` helper; use `fc.constantFrom(...palettePairs)` to assert each text/background pair from the design token palette achieves ≥ 4.5:1 for normal text and ≥ 3:1 for large text

  - [x] 23.2 Write property test for theme persistence round-trip
    - **Property 2: Theme persistence round-trip**
    - **Validates: Requirements 2.1**
    - In `designTokens.test.js`, use `fc.constantFrom('dark','light')` to assert that writing a theme value to `localStorage['theme']` and re-initialising `useTheme` returns the same value

  - [ ]* 23.3 Write property test for loading state renders skeleton or spinner
    - **Property 22: Loading state renders skeleton or spinner**
    - **Validates: Requirements 15.1**
    - In `components.test.jsx`, for a representative page-level component, use `fc.boolean()` for `isLoading` to assert: when `true`, the output contains a Skeleton or spinner element and does not render primary content

  - [ ]* 23.4 Write property test for error state renders message and retry
    - **Property 23: Error state renders message and retry**
    - **Validates: Requirements 15.3**
    - Use `fc.boolean()` for `isError` to assert: when `true`, the output contains an error message text node and a retry button element

- [x] 24. Final checkpoint — full test suite and visual review
  - Run `npm run test` in `frontend/` and confirm all tests pass with zero failures
  - Verify dark mode and light mode visually in the browser for auth pages, all three dashboards, notifications, and chat
  - Confirm route transition animations play on navigation between pages
  - Ensure all tests pass, ask the user if questions arise.
  - _Requirements: 1.1–1.5, 2.1–2.6, 3.1–3.8, 4.1–4.7, 5.1–5.5, 6.1–6.8, 7.1–7.5, 8.1–8.7, 9.1–9.5, 10.1–10.6, 11.1–11.6, 12.1–12.6, 13.1–13.6, 14.1–14.5, 15.1–15.5_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints (tasks 9, 16, 22, 24) ensure incremental validation
- Property tests validate universal correctness properties across generated inputs
- Unit/example tests validate specific rendering scenarios and edge cases
- The design document's 24 correctness properties are fully covered across the test tasks above
- No backend changes are required — all RTK Query slices, Redux state, Socket.io hooks, and routing remain intact
