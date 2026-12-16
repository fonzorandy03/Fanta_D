# Improvement proposals — FantaD

These are proposals for discussion by the FantaD team, not an assertion that the features are absent or a mandate to change the shared architecture. Check current implementation and course requirements before planning work.

## High priority
- Verify the implemented user stories against the current app and documentation. Record gaps and acceptance criteria in the team's existing workflow.
- Expand meaningful tests for sign-in and recovery, league invitations, role permissions and scoring. Keep the existing lint, typecheck and test commands in CI.
- Review Supabase row-level security and server-side validation for league membership and score changes. Test authorized and unauthorized paths using isolated test data.
- Establish separate development and test data or environments where feasible; avoid disrupting the shared database.

## Next
- Define the behavior for offline access, failed requests and synchronization conflicts before adding an offline mode.
- Evaluate accessibility, touch targets, responsive screens and motion settings on representative Android and iOS devices.
- Add E2E tests for critical flows and a repeatable release checklist; consider push notifications only when useful and permitted.
- Keep documentation aligned with shipped behavior, including limitations.

## Technology
Continue using Expo, React Native, TypeScript and Supabase. Native modules or other languages should be added only for a concrete platform requirement and after team agreement.
