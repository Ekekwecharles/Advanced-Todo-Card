# Advanced Todo Card

This project is a single, interactive Todo Card built with vanilla HTML, CSS, and JavaScript. Stage 1 extends the original static Stage 0 card into a more stateful component with editable content, synchronized status controls, responsive behavior, collapsible content, and richer time handling.

## What Changed From Stage 0

- Added an edit mode with labeled form controls for title, description, priority, and due date.
- Added a live status control that stays synchronized with the completion checkbox and visible status text.
- Added a visual priority indicator that changes for `Low`, `Medium`, and `High`.
- Added expand/collapse behavior for long descriptions.
- Added overdue detection and a visible overdue badge.
- Improved time messaging to show more granular relative values and stop updating when the task is completed.
- Expanded responsive handling so the card and edit form hold up better on narrow screens.

## Design Decisions

- A single JavaScript state object acts as the source of truth for title, description, status, priority, and due date.
- The UI is re-rendered from state so status text, checkbox state, priority styles, overdue state, and time labels remain consistent.
- The description collapses only when it crosses a length threshold, which keeps shorter content simple.
- The time hint refreshes every 45 seconds to satisfy the requirement for 30 to 60 second updates without being overly aggressive.
- The component remains framework-free to match the existing Stage 0 implementation and keep the submission lightweight.

## Accessibility Notes

- Edit form inputs use explicit `<label>` elements with matching `for` and `id` attributes.
- The status dropdown has an accessible name.
- The expand/collapse toggle uses `aria-expanded` and `aria-controls`, and the collapsible container has a matching `id`.
- The time hint remains inside an `aria-live="polite"` region so updates are announced without being disruptive.
- Keyboard users can reach the checkbox, status control, expand toggle, edit button, delete button, and save/cancel controls.
- Edit mode returns focus to the Edit button when the form closes and traps focus while the form is open.

## Known Limitations

- The project is intentionally a single card, not a full todo list or persistent app.
- Delete still behaves like a placeholder action and does not remove the card from the page.
- Focus trapping is scoped to the edit form and assumes standard keyboard navigation in the browser.
- Relative time updates are interval-based, so text may refresh within the next cycle rather than exactly at the boundary of each minute.
