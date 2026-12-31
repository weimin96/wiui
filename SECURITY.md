# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in Wii UI (such as XSS via unsanitized rendering, prototype pollution, focus/permission bypass in confirmation dialogs, or cross-session state leakage in AI protocol reducers):

1. **Do not** open a public issue with exploit details.
2. Report it privately to the repository maintainers with:
   - Affected package/component and commit SHA
   - Minimal reproduction steps or test case
   - Expected vs. actual behavior and impact assessment

## Scope & Boundaries

- Wii UI is a client-side React UI component library. Authentication, authorization, CSRF protection, network calls, and model tool execution permissions remain the responsibility of the host application.
- Components avoid `dangerouslySetInnerHTML` and isolate user-provided data from DOM execution contexts.
