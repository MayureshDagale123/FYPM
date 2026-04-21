# Requirements Document

## Introduction

This feature enhances the entire frontend of the FYP (Final Year Project) Management System to deliver a modern, polished, and visually attractive UI/UX. The system currently has a functional but plain interface built with React, Vite, Tailwind CSS, Redux Toolkit (RTK Query), and Framer Motion (already installed). The enhancement covers all three user roles — Admin, Student, and Teacher — across auth pages, layouts, dashboards, and all feature pages. The goal is to introduce a cohesive design system, smooth animations, a high-quality dark/light mode, and structural improvements where needed, without breaking any existing functionality.

## Glossary

- **Design_System**: The shared set of design tokens (colors, typography, spacing, shadows, border radii) and reusable component primitives that all pages consume.
- **Theme**: The active color scheme — either `light` or `dark` — persisted in `localStorage` and applied via the `dark` class on `<html>`.
- **Animation**: A motion effect applied to UI elements using Framer Motion, CSS transitions, or Tailwind animation utilities.
- **Layout**: The shell component (`AdminLayout`, `StudentLayout`, `TeacherLayout`) that wraps all authenticated pages and provides the sidebar, topbar, and mobile navigation.
- **Auth_Pages**: The Login, Register, and ForgotPassword pages accessible without authentication.
- **Dashboard**: The landing page for each role after login, showing summary statistics and quick-access widgets.
- **Sidebar**: The vertical navigation panel visible on desktop screens inside each Layout.
- **Topbar**: The horizontal header bar inside each Layout containing the menu toggle, theme toggle, notification bell, and user avatar.
- **Mobile_Nav**: The bottom navigation bar visible on small screens inside each Layout.
- **Page**: Any individual route component rendered inside a Layout's `<Outlet>`.
- **Card**: A contained UI block with a background, border-radius, and optional shadow used to group related content.
- **Badge**: A small inline label used to convey status (e.g., "active", "pending", "rejected").
- **Skeleton**: A placeholder animation shown while data is loading, matching the shape of the content it replaces.
- **Toast**: A transient notification message shown via `react-hot-toast`.
- **Framer_Motion**: The animation library already present in `package.json` (`framer-motion ^10.17.9`).
- **Tailwind**: The utility-first CSS framework configured in `tailwind.config.js` with `darkMode: 'class'`.

---

## Requirements

### Requirement 1: Design System Foundation

**User Story:** As a developer, I want a unified design token system, so that all pages share consistent colors, typography, spacing, and shadows in both light and dark modes.

#### Acceptance Criteria

1. THE Design_System SHALL define a primary color palette (brand color, surface, background, border, text) as Tailwind CSS custom tokens in `tailwind.config.js`.
2. THE Design_System SHALL define a dark-mode palette that provides sufficient contrast (WCAG AA minimum) for all text-on-background combinations.
3. THE Design_System SHALL define at least three elevation levels (flat, raised, floating) as reusable Tailwind shadow utilities.
4. THE Design_System SHALL define consistent border-radius tokens (sm, md, lg, xl) used across all Card and button components.
5. WHEN the `dark` class is present on `<html>`, THE Design_System SHALL apply the dark palette to all surfaces, text, borders, and icons without any hardcoded color overrides in individual page files.

---

### Requirement 2: Theme Toggle — Dark Mode and Light Mode

**User Story:** As a user, I want to switch between dark and light mode, so that I can use the app comfortably in any lighting condition.

#### Acceptance Criteria

1. THE Theme SHALL persist the user's preference in `localStorage` under the key `theme` and restore it on page load.
2. WHEN the user activates the theme toggle, THE Theme SHALL switch between `light` and `dark` within 300ms using a CSS transition on background and text colors.
3. WHILE in dark mode, THE Theme SHALL render all surfaces, sidebars, topbars, cards, inputs, and modals using the dark palette defined in the Design_System.
4. WHILE in light mode, THE Theme SHALL render all surfaces using the light palette with no dark-mode artifacts.
5. THE Theme SHALL look visually polished and intentional in both modes — not merely an inverted version of the other.
6. THE Topbar SHALL display a sun icon when in dark mode and a moon icon when in light mode, clearly indicating the action that will occur on click.

---

### Requirement 3: Auth Pages — Login, Register, ForgotPassword

**User Story:** As a visitor, I want attractive and welcoming auth pages, so that the first impression of the system is professional and modern.

#### Acceptance Criteria

1. THE Auth_Pages SHALL display a full-screen split layout on desktop: a branded illustration/gradient panel on the left and the form panel on the right.
2. THE Auth_Pages SHALL collapse to a single centered card layout on mobile screens (below `md` breakpoint).
3. WHEN an Auth_Page mounts, THE Animation SHALL fade-in and slide-up the form card using Framer_Motion with a duration of 400–600ms.
4. THE Auth_Pages SHALL display the system name "FYP Management System" and a short tagline in the branded panel.
5. WHEN the user submits a form with invalid or missing fields, THE Auth_Pages SHALL display inline field-level error messages with a shake animation on the invalid field.
6. WHEN the login or register API call is in-flight, THE Auth_Pages SHALL disable the submit button and display a spinner inside it.
7. THE Auth_Pages SHALL support both dark and light modes using the Design_System tokens.
8. THE Auth_Pages SHALL render all interactive elements (inputs, buttons, links) with visible focus rings for keyboard accessibility.

---

### Requirement 4: Layout — Sidebar Enhancement

**User Story:** As an authenticated user, I want a modern, visually refined sidebar, so that navigation feels intuitive and premium.

#### Acceptance Criteria

1. THE Sidebar SHALL display the system logo/wordmark at the top with a gradient or accent color treatment consistent with the role's brand color (blue for Admin, indigo for Student, teal for Teacher).
2. WHEN a nav item is active, THE Sidebar SHALL highlight it with a filled pill/rounded background using the role's primary color and white text.
3. WHEN the user hovers over an inactive nav item, THE Sidebar SHALL animate a subtle background fill using a 150ms ease transition.
4. THE Sidebar SHALL display a user avatar section at the bottom (above logout) showing the user's initials, name, and role badge.
5. WHEN the mobile sidebar opens, THE Animation SHALL slide it in from the left using Framer_Motion with a duration of 250ms.
6. WHEN the mobile sidebar closes, THE Animation SHALL slide it out to the left using Framer_Motion with a duration of 200ms.
7. THE Sidebar SHALL display unread notification counts as animated pulse badges on the Notifications nav item.

---

### Requirement 5: Layout — Topbar Enhancement

**User Story:** As an authenticated user, I want a clean, informative topbar, so that I can quickly access key actions and see my context.

#### Acceptance Criteria

1. THE Topbar SHALL display a breadcrumb or current page title derived from the active route.
2. THE Topbar SHALL display the notification bell with an animated badge showing the unread count.
3. WHEN the unread notification count changes from zero to a positive number, THE Animation SHALL play a subtle scale-pulse on the badge using Framer_Motion.
4. THE Topbar SHALL display the user's avatar (initials-based) and name, linking to the profile page.
5. THE Topbar SHALL use a frosted-glass or solid surface style consistent with the Design_System, with a bottom border separator.

---

### Requirement 6: Dashboard Pages — Admin, Student, Teacher

**User Story:** As a user, I want visually rich dashboards, so that I can understand the system state at a glance.

#### Acceptance Criteria

1. WHEN a Dashboard mounts, THE Animation SHALL stagger-animate the stat cards into view using Framer_Motion with a 60–80ms delay between each card.
2. THE Dashboard SHALL display stat cards with an icon, numeric value, label, and a subtle gradient or accent border consistent with the Design_System.
3. WHEN stat data is loading, THE Dashboard SHALL display Skeleton placeholders matching the shape of the stat cards.
4. THE Dashboard SHALL display charts (bar, pie, donut) with smooth entry animations using Recharts' built-in animation props.
5. THE Admin Dashboard SHALL display a "Groups per Teacher" bar chart with styled axes, gridlines, and a custom tooltip.
6. THE Student Dashboard SHALL display an attendance donut chart with a centered percentage label and a color-coded legend.
7. THE Teacher Dashboard SHALL display a list of assigned groups with status badges and a summary stat row.
8. WHEN a Dashboard quick-action button is clicked, THE Animation SHALL apply a brief scale-down press effect (0.95 scale) using Framer_Motion.

---

### Requirement 7: Page-Level Animations and Transitions

**User Story:** As a user, I want smooth page transitions and element animations, so that the app feels fluid and responsive.

#### Acceptance Criteria

1. WHEN the user navigates between routes, THE Animation SHALL fade-out the leaving page and fade-in the entering page using Framer_Motion `AnimatePresence` with a duration of 200–300ms.
2. WHEN a list of items (groups, students, notifications, etc.) loads, THE Animation SHALL stagger-animate each list item into view with a 40ms delay between items.
3. WHEN a modal or dialog opens, THE Animation SHALL scale it in from 0.95 to 1.0 and fade it in simultaneously using Framer_Motion.
4. WHEN a modal or dialog closes, THE Animation SHALL reverse the entry animation before unmounting.
5. WHEN a Card component mounts on a page, THE Animation SHALL apply a fade-in-up effect with a 300ms duration.

---

### Requirement 8: Reusable Component Library

**User Story:** As a developer, I want a set of reusable UI components, so that all pages maintain visual consistency without duplicating styles.

#### Acceptance Criteria

1. THE Design_System SHALL provide a `Button` component with variants: `primary`, `secondary`, `danger`, `ghost`, and `icon`, each styled consistently across light and dark modes.
2. THE Design_System SHALL provide an `Input` component with consistent border, focus ring, label, and error-state styles.
3. THE Design_System SHALL provide a `Card` component with configurable padding and elevation levels.
4. THE Design_System SHALL provide a `Badge`/`StatusBadge` component mapping status strings to color-coded pill styles.
5. THE Design_System SHALL provide a `Skeleton` component that renders an animated shimmer placeholder of configurable width and height.
6. THE Design_System SHALL provide a `PageHeader` component that renders the page title and optional subtitle with consistent typography.
7. WHEN any reusable component receives a `disabled` prop, THE Component SHALL render with reduced opacity (0.5–0.6) and a `not-allowed` cursor.

---

### Requirement 9: Notifications Pages

**User Story:** As a user, I want a polished notifications page, so that I can easily read and manage my alerts.

#### Acceptance Criteria

1. THE Notifications Page SHALL display each notification as a Card with a title, message, timestamp, and read/unread indicator.
2. WHEN a notification is unread, THE Notifications Page SHALL highlight it with a left accent border and a subtle background tint.
3. WHEN the user marks a notification as read, THE Animation SHALL fade the accent border and background tint out over 300ms.
4. WHEN new notifications arrive via Socket.io, THE Animation SHALL slide the new notification card in from the top of the list.
5. THE Notifications Page SHALL display a "Mark all as read" button that triggers a stagger-fade animation across all unread cards.

---

### Requirement 10: Chat Pages — Student and Teacher

**User Story:** As a user, I want a modern chat interface, so that communication with my group feels natural and engaging.

#### Acceptance Criteria

1. THE Chat Page SHALL display a message list with sent messages right-aligned and received messages left-aligned, using distinct bubble styles.
2. WHEN a new message arrives via Socket.io, THE Animation SHALL slide the message bubble in from the bottom with a 200ms ease-out animation.
3. THE Chat Page SHALL display a typing indicator with an animated three-dot pulse when another user is typing.
4. THE Chat Page SHALL display timestamps on messages in a human-readable relative format (e.g., "2 minutes ago").
5. THE Chat Page SHALL display the sender's initials avatar next to received messages.
6. WHEN the user sends a message, THE Animation SHALL animate the sent bubble appearing from the input area upward.

---

### Requirement 11: Forms and Data Entry Pages

**User Story:** As a user, I want well-designed forms, so that data entry is clear, efficient, and error-free.

#### Acceptance Criteria

1. THE Forms SHALL use the `Input` component from the Design_System for all text, email, password, number, and select fields.
2. WHEN a required field is left empty on submit, THE Forms SHALL display an inline error message below the field with a red accent color.
3. WHEN a field receives focus, THE Forms SHALL animate the border color transition to the primary accent color over 150ms.
4. THE Forms SHALL display a loading spinner inside the submit button while an API call is in-flight.
5. WHEN a form submission succeeds, THE Forms SHALL display a success toast and optionally reset or redirect.
6. WHEN a form submission fails, THE Forms SHALL display an error toast with the server's error message.

---

### Requirement 12: Tables and List Views

**User Story:** As an admin or teacher, I want clean, readable tables and lists, so that I can manage data efficiently.

#### Acceptance Criteria

1. THE Tables SHALL use alternating row backgrounds or a hover highlight to improve row readability.
2. THE Tables SHALL display a Skeleton loader matching the table structure while data is loading.
3. WHEN a table row is hovered, THE Animation SHALL apply a 100ms background transition to a subtle highlight color.
4. THE Tables SHALL display an empty-state illustration or icon with a descriptive message when no data is available.
5. THE Tables SHALL be horizontally scrollable on small screens without breaking the layout.
6. WHERE pagination is applicable, THE Tables SHALL display page controls with clear current-page indication.

---

### Requirement 13: Mobile Responsiveness

**User Story:** As a user on a mobile device, I want the app to be fully usable, so that I can manage my FYP on the go.

#### Acceptance Criteria

1. THE Layout SHALL display the Mobile_Nav at the bottom of the screen on viewports below the `md` breakpoint (768px).
2. THE Mobile_Nav SHALL highlight the active route icon with the role's primary color.
3. THE Sidebar SHALL be hidden on mobile and accessible only via the hamburger menu in the Topbar.
4. ALL Pages SHALL reflow to a single-column layout on mobile without horizontal overflow.
5. THE Auth_Pages SHALL display a single centered card on mobile without the split-panel layout.
6. ALL touch targets (buttons, nav items, links) SHALL have a minimum tap area of 44×44px.

---

### Requirement 14: Accessibility

**User Story:** As a user with accessibility needs, I want the app to be navigable and readable, so that I can use it regardless of ability.

#### Acceptance Criteria

1. ALL interactive elements (buttons, links, inputs, selects) SHALL have visible focus rings when navigated via keyboard.
2. ALL images and icon-only buttons SHALL have descriptive `aria-label` or `alt` attributes.
3. THE Theme SHALL maintain a minimum contrast ratio of 4.5:1 for normal text and 3:1 for large text in both light and dark modes (WCAG AA).
4. ALL form fields SHALL have associated `<label>` elements or `aria-label` attributes.
5. WHEN a modal opens, THE Modal SHALL trap focus within it and restore focus to the trigger element on close.

---

### Requirement 15: Performance and Loading States

**User Story:** As a user, I want the app to feel fast and responsive, so that I am never left wondering if something is happening.

#### Acceptance Criteria

1. WHEN any API query is in a loading state, THE Page SHALL display a Skeleton or spinner appropriate to the content being loaded.
2. THE Skeleton components SHALL use a shimmer animation (left-to-right gradient sweep) to indicate active loading.
3. WHEN an API query returns an error, THE Page SHALL display a user-friendly error message with a retry option.
4. THE Animation durations SHALL not exceed 600ms for any single transition to avoid perceived sluggishness.
5. THE Design_System SHALL use `will-change: transform` or `will-change: opacity` only on elements that are actively animating, to avoid unnecessary GPU layer promotion.
