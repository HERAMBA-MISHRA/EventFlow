# EventFlow Block 3 Implementation Report

## Delivered workflow

An organizer can configure a registration form in the event workspace, try it in participant preview, publish the form and event, and share the public link or its QR code. A guest can register without signing in and receives a registration ID. The response appears in the organizer’s spreadsheet, where the organizer can search, sort, filter, edit, cancel, or remove it. Manual entry uses the same question validation. Excel and CSV downloads support all, filtered, or selected participants across pages.

## Technical decisions

- `/register/:slug` uses a guest-only public API. It returns selected event and form fields, excludes private online meeting links, and validates answers against the saved questions. Organizer roster and export APIs check event ownership, session role, and CSRF on writes.
- MongoDB stores participant rows with stable UUIDs, normalized emails, typed answers and question snapshots. A transaction serializes seat mutations through the event document and refreshes its active count. The event/email unique index prevents duplicate registrations, including concurrent requests.
- Active registrations consume capacity. Cancelling frees a seat and allows organizer reactivation when space is available. Removing hides the registration and retains the original history and email reservation. Events with response history cannot be permanently deleted.
- After a response exists, question IDs, types, and choices already in use remain intact. Organizers can rename or reorder questions, relax requirements, add choices, and add optional questions. Stored question snapshots preserve how a response was originally collected.
- `qrcode` generates shareable QR codes locally in the browser and loads on demand. `write-excel-file` generates standard XLSX files with typed cells, column widths, and a frozen header. CSV explicitly neutralizes formula-like strings. [Workbook library documentation](https://gitlab.com/catamphetamine/write-excel-file/-/blob/main/README.md)

## Verification

| Check | Result | Exit code |
|---|---:|---:|
| Event lifecycle and quota regression | 21 passed | 0 |
| Focused public registration and roster suite | 15 passed | 0 |
| Complete npm suite | 99 passed | 0 |
| Disposable headless browser workflow | Passed | 0 |
| Production frontend build | Passed | 0 |
| Production dependency audit | 0 vulnerabilities reported | 0 |

The browser check covered form preview and publication, QR generation, guest submission, roster display, and an XLSX download. Integration tests used an isolated local MongoDB replica set. The Vite build emitted a main bundle size warning.

## Demonstration

1. Run `npm run server` and `npm run dev` against a disposable MongoDB replica set. Create an event with a future registration deadline.
2. Open Registration Form, add a required choice question, and test the participant preview. Publish the form and the event. Copy the link or generate its QR code.
3. Open the link in a private browser window, submit a guest registration, then open the organizer’s Participants tab. Confirm the response values, registration ID, and active count.
4. Select a row or set a filter and download Excel and CSV. Cancel an active test registration and confirm that one seat is available again.

Set `VITE_PUBLIC_APP_URL` and `VITE_API_URL` for deployment, configure the corresponding API CORS origin, and route direct frontend links to the SPA entry point. Local links are intended for local testing. Exports run in the request and can use substantial memory on large rosters. The next block is Participant Communication and Judge Assignment.
