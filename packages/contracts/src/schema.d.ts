/* Generated from services/api/openapi/openapi.json by `pnpm --filter @erase/contracts generate`. Do not edit. */

export interface paths {
    "/v1/admin/admins": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Everyone who may use the admin app (owner) */
        get: operations["listAdmins"];
        put?: never;
        /**
         * Add a staff member (owner)
         * @description They sign in with the Google account at this address. The first sign-in ties that Google account to them, and they set up an authenticator app then.
         */
        post: operations["addAdmin"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/admins/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Change a staff member’s role or access (owner)
         * @description Change the role, disable or enable, or clear the authenticator (a lost phone). Disabling and clearing end their sessions at once. Nobody can change their own access here.
         */
        patch: operations["updateAdmin"];
        trace?: never;
    };
    "/v1/admin/audit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The audit log, newest first (owner)
         * @description Looking at the log is itself recorded (`admin.audit.viewed`) before the entries are returned. Page with `before`.
         */
        get: operations["listAuditLog"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/audit/export": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Download the audit log as CSV (owner)
         * @description The entries for a range of days, oldest first, as one CSV file with a header row. The range is in UTC days, 30 days up to today unless `from` and `to` say otherwise, and at most 366 days. Filters are the same as the list. The export is itself recorded (`admin.audit.exported`, with the range) before any entry is read. A cell a spreadsheet would read as a formula starts with an apostrophe.
         */
        get: operations["exportAuditLog"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/auth/google/callback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Google redirects back here after admin sign-in
         * @description Always redirects to the admin app’s `/sign-in`: `?step=enroll` (set up the authenticator app) or `?step=verify` (enter its code) after Google, or `?auth_error=<reason>` (`access_denied`, `invalid_state`, `exchange_failed`, `not_allowed`). Sets the admin cookie for a 10-minute second-factor step.
         */
        get: operations["finishAdminGoogleAuth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/auth/google/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Start admin sign-in with Google
         * @description The admin app’s own sign-in, with its own redirect URI and cookies. Only addresses an owner added can finish it, and Google only identifies the person: the session it starts needs the code from an authenticator app before anything else works.
         */
        get: operations["startAdminSignIn"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Sign out of admin
         * @description Ends the admin session on the server and clears the admin cookie. Works before the second factor too.
         */
        post: operations["adminLogout"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/auth/totp/enroll": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Set up the authenticator app
         * @description A new secret for the authenticator app. Works until a code from it has been accepted once; calling it again replaces the unconfirmed secret.
         */
        post: operations["enrollAdminTotp"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/auth/totp/verify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Enter the code from the authenticator app
         * @description A right code finishes sign-in: the session becomes active for 8 hours (never extended) under a new cookie. A code works once. The fifth wrong code ends the session.
         */
        post: operations["verifyAdminTotp"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/contacts/demand": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The most wanted companies with no verified contact (owner, operator)
         * @description Domains and counts only, never a person (ADR 0013). A domain held by fewer than 5 people is not named and its count is not shown; only how many such domains there are. Refreshed daily. Recorded (`admin.contacts.demand_viewed`).
         */
        get: operations["getContactDemand"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/contacts/found": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Contacts discovery found, waiting for review (owner, operator)
         * @description Each with the page it came from and the passage it was in. A found contact is never used for sending until a review verifies it. No count of people is shown. Recorded (`admin.contacts.review_viewed`).
         */
        get: operations["listFoundContacts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The signed-in staff member, and the admin CSRF token
         * @description Works before the second factor, so the admin app knows which step to show.
         */
        get: operations["getAdminMe"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/metrics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The success measures for a range of days (owner)
         * @description The seven measures of PRD section 10, counted from request records: numbers only, never a person, company, address or text. UTC days, 30 days up to today unless `from` and `to` say otherwise, at most 366. Looking is itself recorded (`admin.metrics.viewed`, with the range). The same report is printed by `pnpm --filter @erase/api metrics`.
         */
        get: operations["getMetrics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/operations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Scans, inboxes and background jobs (owner, operator)
         * @description Counts and times only. Recorded (`admin.operations.viewed`).
         */
        get: operations["getAdminOperations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/overview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * People, requests by status and the needs-attention queue (owner, operator)
         * @description Counts only. Recorded (`admin.overview.viewed`).
         */
        get: operations["getAdminOverview"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Requests, newest first (owner, operator)
         * @description Status, company, channel and dates. No address, text or reply. Read-only: admin never sends, approves or changes a request. Recorded (`admin.requests.viewed`). Page with `before`.
         */
        get: operations["listAdminRequests"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Look a person up by exact address (owner, operator, support)
         * @description Matches the sign-in address or any connected inbox address exactly, case ignored. Addresses come back masked. Each person found is recorded (`admin.users.looked_up`) before anything is returned; the address searched for is not recorded.
         */
        get: operations["lookUpUser"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/users/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * One person, masked unless revealed (owner, operator, support)
         * @description Status, inboxes and counts of companies and requests by status. Never email content, which is not stored. Addresses are masked unless you hold a reveal for this person. Recorded (`admin.user.viewed`, or `admin.user.viewed_revealed`) before anything is returned.
         */
        get: operations["getAdminUser"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/users/{id}/reveal": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Show a person’s addresses for 10 minutes (owner)
         * @description Needs a reason, which is recorded with the reveal (`admin.user.revealed`) before the addresses are returned. The reveal is yours alone and ends after 10 minutes; a new one is a new record.
         */
        post: operations["revealAdminUser"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/auth/google/callback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Google redirects back here
         * @description The one callback registered with Google, for both sign-in and inbox connect (told apart by server-side state). Always answers with a redirect to the web app: on success to the app, on failure to `/?auth_error=<reason>` (reasons: `access_denied`, `invalid_state`, `exchange_failed`, `scopes_missing`, `no_refresh_token`, `inbox_limit`, `account_unavailable`) and, after connecting an inbox, `/?inbox=connected`. A successful sign-in sets the `erase_session` cookie.
         */
        get: operations["finishGoogleAuth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/auth/google/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Start Google sign-in
         * @description Redirects the browser to Google (scopes `openid email profile`, PKCE, a one-time state). Sets a short-lived `erase_oauth_state` cookie that the callback checks. Sign-in only identifies the user: connecting an inbox is a separate consent.
         */
        get: operations["startSignIn"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Sign out
         * @description Revokes the session on the server and clears the cookie.
         */
        post: operations["logout"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/companies": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Companies that may hold the user’s data
         * @description The user’s detected companies, as shown to them: sending services, mailbox providers, the user’s own and employer domains, and companies marked "not mine" are left out of `companies` and listed in `excluded`. Every result is a hint from header metadata (company, dates and signal names), never a statement of fact. No pagination yet.
         */
        get: operations["listCompanies"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/companies/{id}/keep": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Keep this company
         * @description Marks a company as one the user wants to keep. No request is offered for it: creating one answers outcome `kept`, and a drafted or approved request is refused at approve and send (409 `kept`) until this is cleared. Editing and closing still work, and a request already sent is unaffected. Idempotent.
         */
        put: operations["keepCompany"];
        post?: never;
        /**
         * Undo "keep this"
         * @description Clears the flag, so requests can be made for the company again and a refused request can go on. Idempotent.
         */
        delete: operations["unkeepCompany"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/companies/{id}/not-mine": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Mark a company as not mine
         * @description The company leaves the user’s list and is listed in `excluded`. In the same step "keep" is cleared, a draft not sent yet is closed and an unsent follow-up draft is cancelled. A request already sent stays: its replies are still checked and no follow-up is offered. A later scan does not bring the company back. Idempotent. The choice may be forgotten when a disconnected inbox is purged.
         */
        put: operations["markCompanyNotMine"];
        post?: never;
        /**
         * Undo "not mine"
         * @description The company returns to the user’s list. Drafts closed when it was marked stay closed, and a new one can be made. Idempotent.
         */
        delete: operations["undoCompanyNotMine"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/inboxes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The user’s inboxes */
        get: operations["listInboxes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/inboxes/connect/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Start connecting an inbox
         * @description Show the "what we read, what we keep, what we never do" panel first, then call this and send the browser to `authorizationUrl`. Asks Google for Gmail read-only (header metadata for the scan) and send (used only after the user approves a request). Sets the `erase_oauth_state` cookie. Up to 5 inboxes per user.
         */
        post: operations["startInboxConnect"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/inboxes/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Disconnect an inbox
         * @description Revokes the Google token, drops the stored token, stops scans and starts the 30-day retention clock.
         */
        delete: operations["disconnectInbox"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/inboxes/{id}/auto-resync": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * How often an inbox is rescanned
         * @description Every 6, 12 or 24 hours, or 0 for off. The default is 24. A rescan reads message headers only, like the first scan; companies marked not mine stay out, kept ones stay kept, and sent requests are untouched. Stops when the inbox is disconnected or its grant is revoked, and when the account is deleted. Idempotent.
         */
        put: operations["setInboxAutoResync"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/inboxes/{id}/auto-resync-notice": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** The person has seen the notice about automatic rescans */
        post: operations["dismissAutoResyncNotice"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/inboxes/{id}/scan": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The latest scan of an inbox */
        get: operations["getScan"];
        put?: never;
        /**
         * Scan an inbox for companies
         * @description Reads message headers only (never bodies) in the background. Idempotent: while a scan is active, the same call returns it (200) instead of starting another (202). Poll `GET /v1/inboxes/{id}/scan` for progress.
         */
        post: operations["startScan"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The signed-in user, and the CSRF token
         * @description Call this after sign-in and keep `csrfToken`: every state-changing call must send it in `x-csrf-token`.
         */
        get: operations["getMe"];
        put?: never;
        post?: never;
        /**
         * Ask to delete the account
         * @description Starts the undo period (7 days by default). Gmail access is asked to be revoked for every inbox now, and reply checks, follow-ups and sending stop for this person. After the undo period the personal data is deleted and only a tombstone with no personal data stays. `POST /v1/me/deletion/undo` cancels it; `POST /v1/me/deletion/now` skips the wait. The copies of sent requests in the person’s own Gmail are not touched. Asking again keeps the first end date.
         */
        delete: operations["deleteMe"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/me/deletion": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Where deletion stands
         * @description For the “Your data” screen. While deletion is pending it says when the data is deleted, that sending and checking are paused, and whether the person must remove Google access themselves.
         */
        get: operations["getDeletion"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/me/deletion/now": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Delete now
         * @description Skips the undo period. Works whether or not deletion was asked for before. The personal data is deleted at once (a very large account may take a few runs, then `status` is `deleting` with `canUndo` false). Every session ends and the session cookie is cleared. The copies of sent requests in the person’s own Gmail are not touched.
         */
        post: operations["deleteNow"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/me/deletion/undo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Undo the deletion
         * @description Only inside the undo period. Everything the person had is still there. Their Gmail inboxes were disconnected when deletion was asked for, so they connect them again to scan or follow up.
         */
        post: operations["undoDeletion"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/me/export": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Download my data
         * @description The companies list and the request history Erase.me holds about the signed-in person, as one JSON file (`Content-Disposition: attachment`). Built on demand from their own rows and never stored. It has no ids, tokens, hashes or reply content: a reply is only counted. Works while deletion is pending, since “Your data” is the one place that still works then. Limited per person.
         */
        get: operations["exportMyData"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/registry/companies/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * One company’s record
         * @description The same numbers as the leaderboard for one company. Below the thresholds it answers `enoughRequests: false` and no number at all, not even a count. Public, no session, cached for 5 minutes.
         */
        get: operations["getRegistryCompany"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/registry/leaderboard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Companies that meet the thresholds, with their numbers
         * @description Read from the numbers the hourly refresh recomputes from request events. A company appears only with the methodology’s minimum counted requests from its minimum of different people (F9-AC1); every number comes with its sample size and dates (F9b-AC2). Answers are reported by users and count only with a reply from the company’s domain. Public, no session, cached for 5 minutes. Never per-request data (F9-AC2).
         */
        get: operations["getRegistryLeaderboard"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/registry/methodology": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * How the public registry counts requests
         * @description The methodology in effect today (PRD F9b rule 8): thresholds, the evidence rule, labels, exclusions and limitations, with its version and the history of versions. Public, no session, cached for 5 minutes. No company or request data.
         */
        get: operations["getRegistryMethodology"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The user’s requests */
        get: operations["listRequests"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/drafts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Draft requests for companies
         * @description Makes a draft request for each company, from a fixed template. Always 200: each company has its own outcome. `created` and `existing` are email requests; `use_form` is a web-form company (the draft is for copy and paste, with `formUrl`); `kept` means the user chose to keep it; `blocked` has a `reason` (`must_keep`, `no_contact`, `company_excluded`, `not_found`...). Nothing is sent and no deletion is promised: a draft is a polite request.
         */
        post: operations["createRequestDrafts"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * A request with its current draft
         * @description Includes the draft the user would approve, the event history, whether it can be sent, and everything blocking it.
         */
        get: operations["getRequest"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Approve the draft
         * @description Records the user’s approval of exactly the draft version they were shown (`draftHash`). The guards run again: a must-keep or kept company, a missing contact, a web-form company, an ID-like number or an unresolved [OPEN] placeholder all refuse it.
         */
        post: operations["approveRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/close": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Close a request before it is sent
         * @description Discards a drafted or approved request and frees the company for a new one.
         */
        post: operations["closeRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/draft": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Edit the draft
         * @description Creates a new draft version with a new hash and puts an approved request back to `drafted`: the earlier approval no longer counts. The recipient cannot be edited. Text containing an ID-like number is refused and not stored. Refused while a send is running or after it was sent.
         */
        patch: operations["editRequestDraft"];
        trace?: never;
    };
    "/v1/requests/{id}/followup": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Prepare the follow-up to a request with no reply
         * @description Offered once `FOLLOWUP_AFTER_DAYS` (30 by default) have passed since the message was sent, and no reply from a person has arrived. An automatic reply (out of office and similar) does not stop the clock; a reply from a person or an outcome the person reported ends the wait. One follow-up per request (`FOLLOWUP_MAX`). Makes the draft from a fixed, polite template that asks for a reply and claims no deadline was missed; the statute paragraph stays behind the same verified-citation gate as the first message. The request moves from `sent` to `no_reply`. Asking again returns the draft that exists. The guards of the first request run again: a must-keep or kept company, a verified contact that has not changed. Nothing is sent. For a web-form request the follow-up is copy-only.
         */
        post: operations["createFollowup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/followup/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Approve the follow-up draft
         * @description Records the person’s approval of exactly the follow-up version they were shown (`draftHash`). A changed draft answers 409 `draft_changed`, and the call is never retried by itself. The guards run again, including the unresolved [OPEN] line. A web-form follow-up is not approved here: it answers 409 `use_form`; copy it and use `/followup/submitted`.
         */
        post: operations["approveFollowup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/followup/draft": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Edit the follow-up draft
         * @description Creates a new version of the follow-up draft with a new hash and puts an approved follow-up back to `drafted`: the earlier approval no longer counts. The recipient cannot be edited. Text containing an ID-like number is refused and not stored. If the draft changed since the person saw it (`baseHash` is not the latest) the edit is refused with `draft_changed` and not retried.
         */
        patch: operations["editFollowupDraft"];
        trace?: never;
    };
    "/v1/requests/{id}/followup/send": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Send an approved follow-up, in the same Gmail conversation
         * @description Needs an `Idempotency-Key`: a repeat with the same key returns the first answer and never sends twice. Needs the person’s approval of the exact current follow-up draft (also enforced in the database), the first request’s guards, and the same real-send gates as the first message. Real sending also stays off until the follow-up wording has been signed off. In development and test the fake sender answers `delivery: "fake"` and nothing leaves the machine. A reply or a reported outcome since the draft was made stops it. An unknown outcome (a timeout) leaves the follow-up unsent and is not retried automatically.
         */
        post: operations["sendFollowup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/followup/submitted": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Say the follow-up was pasted into the company’s web form
         * @description For a web-form request only. Nothing is sent from here: the person copied the follow-up into the form and says so, naming the exact draft they copied (`draftHash`). It is recorded like an approval and a send: the guards run again and the follow-up becomes `submitted`. Saying it again changes nothing. An email request answers 409 `not_a_form_request`.
         */
        post: operations["markFollowupSubmitted"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/outcome": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Report what the company answered
         * @description The person reports the outcome: `confirmed_erased`, `refused`, `needs_more_info`, or `no_answer_yet` to take a report back. Erase.me never infers it, not from a reply it found and not from who sent it, and it always shows as "Reported by you", never as a verified fact. It can be set whether or not a reply was detected (the answer may have come by phone or through the form), and changed later. `no_answer_yet` returns the request to `sent`, or to `no_reply` once the follow-up day has passed. Saying the same thing again changes nothing. Only a sent request has an outcome: a draft, a closed or a bounced request answers 409 `invalid_transition`.
         */
        put: operations["setRequestOutcome"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/possible-reply": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Say whether a message is a reply to a web-form request
         * @description A web form leaves no mail thread, so a message from the company domain received after submitting is only possible. `isReply: true` moves the request to reply received, as the person’s own word. `false` sets it aside. Message headers only.
         */
        post: operations["answerPossibleReply"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/proof-pack": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The proof pack: a PDF record of a sent request
         * @description A PDF for the person’s own records (PRD F7-AC3): who it went to and when, the exact text they approved, follow-ups, reply counts and labels, the outcome they reported, the timeline, and the fingerprint of every draft version. Only approved and sent texts appear in full; other versions appear by fingerprint only. No reply text is included, because none is kept. Downloading is recorded (`request.proof_pack_downloaded`).
         */
        get: operations["getRequestProofPack"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/send": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Send an approved request from the user’s Gmail
         * @description Needs an `Idempotency-Key` header: a repeat with the same key returns the first answer and never sends twice. Needs a user approval of the exact current draft (also enforced in the database), a verified contact, a company that is neither must-keep nor kept, and text without ID-like numbers or an [OPEN] placeholder. In development and test the sender is fake and the response says so (`delivery: "fake"`, with a `notice`); real sending stays off until it is explicitly enabled. If Gmail does not confirm, the request is left unsent and the user is told to check the Sent folder: it is never retried automatically (`send_outcome_unknown`).
         */
        post: operations["sendRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/requests/{id}/submitted": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Say the draft was pasted into the company’s web form
         * @description For a company that takes requests through a web form. Nothing is sent from here: the person copied the draft into the form and says so. It is recorded like a send: the person approves the exact draft they copied (`draftHash`), the guards run again (a must-keep or kept company, a verified form contact, ID-like numbers and the unresolved [OPEN] line), and the request becomes `sent` with channel `web_form`, which starts the clock for a reply. There is no Gmail thread to follow, so reply checks do not apply and the person reports the outcome. Saying it again changes nothing. An email company answers 409 `not_a_form_request`.
         */
        post: operations["markRequestSubmitted"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/scan-limits": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * What a scan reads at most
         * @description Shown beside "Scan again". A scan stops after `maxMessages` matching messages; `windowYears` limits how far back it reads (null: the whole mailbox).
         */
        get: operations["getScanLimits"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        AccountDeletion: {
            /**
             * @description `deleting`: asked for, and can be undone until `deleteAfter`. `deleted`: the personal data has been removed. `active`: no deletion is pending.
             * @enum {string}
             */
            status: "active" | "deleting" | "deleted";
            requestedAt: string | null;
            /** @description When the personal data is deleted if it is not undone. Until then the person can undo it. */
            deleteAfter: string | null;
            canUndo: boolean;
            /** @description True while deletion is pending: reply checks, follow-ups and sending are stopped for this person. */
            paused: boolean;
            /** @description Erase.me asks Google to remove its access to each inbox when deletion is asked for. */
            googleAccess: {
                /** @description How many inboxes Google did not confirm removing access for. A count only. */
                notRevoked: number;
                /** @description Set when `notRevoked` is above zero: tells the person to remove Erase.me in their Google account settings. */
                message: string | null;
            };
            /** @description Always says that the copies of sent requests in the person’s own Gmail are not touched. */
            gmailCopies: string;
            notice: string;
        };
        AdminContactDemand: {
            refreshedAt: string | null;
            /** @description Companies with no verified contact that 5 or more people have, most wanted first */
            domains: {
                domain: string;
                holders: number;
            }[];
            /** @description How many more domains are queued with fewer than 5 people each. They are not named and their counts are not shown */
            fewerThanFive: number;
        };
        AdminFoundContacts: {
            contacts: {
                /** @description Prefixed ULID (`cct_` followed by 26 characters) */
                id: string;
                company: {
                    /** @description Prefixed ULID (`cmp_` followed by 26 characters) */
                    id: string;
                    name: string;
                    domain: string | null;
                };
                /** @enum {string} */
                channel: "email" | "web_form";
                /** @description The address, or the form’s https URL, as the page gave it */
                value: string;
                /** Format: uri */
                sourceUrl: string;
                /** @description The passage of the page it was found in */
                snippet: string;
                /** @constant */
                status: "auto_found";
                foundBy: string;
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                foundAt: string;
            }[];
        };
        AdminList: {
            admins: components["schemas"]["AdminView"][];
        };
        AdminMe: {
            /** @description Prefixed ULID (`adm_` followed by 26 characters) */
            id: string;
            /** @description The staff member’s own sign-in address */
            email: string;
            name: string | null;
            /**
             * @description `owner`: everything. `operator`: requests, companies, users masked. `support`: tickets and masked user lookup.
             * @enum {string}
             */
            role: "owner" | "operator" | "support";
            /**
             * @description `pending_2fa` until the code from the authenticator app is accepted. Only the second-factor routes work then.
             * @enum {string}
             */
            stage: "pending_2fa" | "active";
            /**
             * @description `not_set_up`: call the enrol route first
             * @enum {string}
             */
            secondFactor: "set_up" | "not_set_up";
            /**
             * Format: date-time
             * @description The session ends then, whatever happens. It is never extended.
             */
            expiresAt: string;
            /** @description Send this in the `x-csrf-token` header on every admin POST, PATCH and DELETE */
            csrfToken: string;
        };
        AdminOperations: {
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            generatedAt: string;
            /** @description Scans of the last 7 days by status */
            scans: {
                [key: string]: number;
            };
            /** @description Inboxes by status */
            inboxes: {
                [key: string]: number;
            };
            /** @description The last run of each recorded task */
            jobs: {
                task: string;
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                lastRunAt: string;
                dryRun: boolean;
                counts: {
                    [key: string]: number;
                };
            }[];
            registryRefreshedAt: string | null;
            contacts: {
                demandRefreshedAt: string | null;
                domainsQueued: number;
                discoveryEnabled: boolean;
                lastDiscoveryAt: string | null;
                awaitingReview: number;
            };
        };
        AdminOverview: {
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            generatedAt: string;
            people: {
                total: number;
                active: number;
                deleting: number;
                /** @description With at least one connected inbox */
                withInbox: number;
            };
            /** @description Requests by status */
            requests: {
                [key: string]: number;
            };
            /** @description The needs-attention queue, as counts */
            attention: {
                /** @description Sent, past the due date, no reply */
                pastDueNoReply: number;
                /** @description A reply came; the person has not said what it was */
                replyNeedsOutcome: number;
                /** @description Approved more than a day ago and not sent */
                approvedNotSent: number;
                bounced: number;
                inboxErrors: number;
                /** @description In the last 7 days */
                failedScans: number;
                /** @description Found contacts waiting for review */
                contactsToReview: number;
            };
        };
        AdminRequestPage: {
            requests: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
                /** @description Prefixed ULID (`usr_` followed by 26 characters) */
                userId: string;
                company: string;
                /** @enum {string} */
                channel: "email" | "web_form";
                /** @enum {string} */
                status: "drafted" | "approved" | "sent" | "reply_received" | "replied_deleted" | "replied_info_requested" | "replied_refused" | "replied_legal_reason" | "no_reply" | "closed" | "bounced";
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                createdAt: string;
                sentAt: string | null;
                dueAt: string | null;
                followupsSent: number;
            }[];
            /** @description Pass as `before` for the next, older page. Null on the last page */
            nextBefore: string | null;
        };
        AdminResponse: {
            admin: components["schemas"]["AdminView"];
        };
        AdminSignedIn: {
            /** @constant */
            stage: "active";
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            expiresAt: string;
        };
        AdminUserDetail: {
            /** @description Prefixed ULID (`usr_` followed by 26 characters) */
            id: string;
            /** @description Masked, like `n***@g***.com`, unless `masked` is false */
            email: string;
            /** @description False only while this staff member holds a reveal for this person */
            masked: boolean;
            /** @description When the reveal ends; null while masked */
            revealedUntil: string | null;
            /** @enum {string} */
            status: "active" | "suspended" | "deleting";
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            createdAt: string;
            deletionDueAt: string | null;
            inboxes: {
                /** @description Prefixed ULID (`inb_` followed by 26 characters) */
                id: string;
                /** @description Masked, like `n***@g***.com`, unless `masked` is false */
                email: string;
                /** @enum {string} */
                status: "connected" | "disconnected" | "error";
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                connectedAt: string;
                lastScanAt: string | null;
            }[];
            /** @description Detected companies by status */
            companies: {
                [key: string]: number;
            };
            /** @description Requests by status */
            requests: {
                [key: string]: number;
            };
        };
        AdminUserLookup: {
            /** @description At most 10 */
            users: {
                /** @description Prefixed ULID (`usr_` followed by 26 characters) */
                id: string;
                /** @description Masked, like `n***@g***.com`, unless `masked` is false */
                email: string;
                /** @enum {string} */
                status: "active" | "suspended" | "deleting";
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                createdAt: string;
            }[];
        };
        AdminView: {
            /** @description Prefixed ULID (`adm_` followed by 26 characters) */
            id: string;
            email: string;
            /** @description From Google at the first sign-in; null before it */
            name: string | null;
            /**
             * @description `owner`: everything. `operator`: requests, companies, users masked. `support`: tickets and masked user lookup.
             * @enum {string}
             */
            role: "owner" | "operator" | "support";
            /** @enum {string} */
            status: "active" | "disabled";
            /** @enum {string} */
            secondFactor: "set_up" | "not_set_up";
            lastSignInAt: string | null;
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            createdAt: string;
        };
        AuditEntry: {
            /** @description Prefixed ULID (`aud_` followed by 26 characters) */
            id: string;
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            at: string;
            /** @enum {string} */
            actorType: "user" | "system" | "admin";
            actorId: string | null;
            /** @description The admin’s role at the time. Admin entries only */
            role: string | null;
            /** @description For example `admin.sign_in`, `request.sent`, `admin.audit.viewed` */
            action: string;
            targetType: string | null;
            targetId: string | null;
            reason: string | null;
            /** @description The admin’s address. Admin entries only; never a user’s */
            ip: string | null;
            requestId: string | null;
        };
        AuditPage: {
            entries: components["schemas"]["AuditEntry"][];
            /** @description Pass as `before` for the next, older page. Null on the last page */
            nextBefore: string | null;
        };
        AutoResyncBody: {
            hours: 0 | 6 | 12 | 24;
        };
        CompanyItem: {
            /** @description The detected-company id. Use it for keep and for creating a request. */
            id: string;
            /** @description Display name, from the catalog or cleaned from the sender domain */
            company: string;
            domain: string;
            /** @description Calendar date, YYYY-MM-DD */
            firstSeen: string;
            /** @description Calendar date, YYYY-MM-DD */
            lastSeen: string;
            /** @description The header signals this result is based on */
            signals: ("welcome" | "receipt" | "verify" | "transactional" | "list_unsubscribe" | "newsletter")[];
            /**
             * @description `high` means the company likely holds data about the user; `low` means it may. Never certainty.
             * @enum {string}
             */
            confidence: "high" | "low";
            /** @description Needed to keep an account working (for example the account provider). No deletion request is offered. */
            mustKeep: boolean;
            /** @description The company may have to keep some records by law (for example lenders and brokers). A request is still offered, with a paragraph that asks which records are kept and why. Never true with `mustKeep`. */
            mayKeepRecords: boolean;
            /** @enum {string} */
            category: "loan_app" | "wallet_payments" | "broker_investing" | "credit" | "ecommerce" | "travel" | "streaming" | "education" | "social" | "saas" | "account_provider" | "games" | "other";
            /** @description The company’s own account-deletion page, shown before a request by email. Never set for a must-keep company. */
            selfServeUrl: string | null;
            /** @description The user chose "keep": no request is offered, and a drafted or approved one is refused at approve and send until cleared */
            kept: boolean;
            /** @description A hint from message dates: a receipt or similar lately, or nothing for a long time. Null when neither. A hint, never a decision. */
            activity: ("looks_in_use" | "looks_unused") | null;
            /** @description The request that is not yet closed or bounced, if any */
            openRequest: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
                /** @enum {string} */
                status: "drafted" | "approved" | "sent" | "reply_received" | "replied_deleted" | "replied_info_requested" | "replied_refused" | "replied_legal_reason" | "no_reply" | "closed" | "bounced";
            } | null;
            /** @description First found in the latest finished scan of its inbox, and that was not the first scan */
            newSinceLastScan: boolean;
            /** @description The grievance contact, or null: no contact yet */
            contact: {
                /** @enum {string} */
                channel: "email" | "web_form";
                email: string | null;
                formUrl: string | null;
                /**
                 * Format: uri
                 * @description The company’s own page the contact came from
                 */
                sourceUrl: string;
                /** @description Calendar date, YYYY-MM-DD */
                foundOn: string;
                /** @description A person has checked it. One that is not can be drafted but never approved or sent */
                reviewed: boolean;
                /** @description 180 days or older */
                dueForCheck: boolean;
            } | null;
        };
        CompanyList: {
            companies: components["schemas"]["CompanyItem"][];
            /** @description Companies the user marked "not mine", most recent first, so the choice can be undone */
            excluded: components["schemas"]["ExcludedCompany"][];
        };
        CompanyResponse: {
            company: components["schemas"]["CompanyItem"];
        };
        ConnectStart: {
            /**
             * Format: uri
             * @description Send the browser here. It is Google’s consent screen for Gmail read and send access.
             */
            authorizationUrl: string;
        };
        CreateDraftsResponse: {
            results: components["schemas"]["DraftOutcome"][];
        };
        /** @description Download my data (F15): the companies list and request history Erase.me holds about the person. No ids, tokens, hashes or reply content. */
        DataExport: {
            /** @constant */
            format: "erase-me-data";
            /** @constant */
            version: 1;
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            generatedAt: string;
            /** @description What the file holds and what it does not, in plain words. */
            about: string;
            companies: {
                name: string;
                domains: string[];
                /** @enum {string} */
                category: "loan_app" | "wallet_payments" | "broker_investing" | "credit" | "ecommerce" | "travel" | "streaming" | "education" | "social" | "saas" | "account_provider" | "games" | "other";
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                firstSeen: string;
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                lastSeen: string;
                /** @description The kinds of mail seen from this company, from headers only. */
                signals: string[];
                /** @enum {string} */
                status: "active" | "not_mine" | "requested";
                /** @description When the person chose to keep this company, if they did. */
                keptAt: string | null;
            }[];
            requests: {
                company: string;
                /** @enum {string} */
                channel: "email" | "web_form";
                /** @enum {string} */
                status: "drafted" | "approved" | "sent" | "reply_received" | "replied_deleted" | "replied_info_requested" | "replied_refused" | "replied_legal_reason" | "no_reply" | "closed" | "bounced";
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                createdAt: string;
                sentAt: string | null;
                followupDueAt: string | null;
                /** @description What the person reported. Never inferred. */
                outcome: ("confirmed_erased" | "refused" | "needs_more_info" | "legal_reason_cited" | "no_answer_yet") | null;
                text: {
                    /** @description True for the exact text the person approved. False for the latest draft when none was approved. */
                    approved: boolean;
                    to: string;
                    subject: string;
                    body: string;
                } | null;
                followups: {
                    number: number;
                    /** @enum {string} */
                    status: "drafted" | "approved" | "sent" | "submitted" | "cancelled";
                    sentAt: string | null;
                    text: {
                        /** @description True for the exact text the person approved. False for the latest draft when none was approved. */
                        approved: boolean;
                        to: string;
                        subject: string;
                        body: string;
                    } | null;
                }[];
                /** @description Counts and a time, found from message headers. Erase.me does not keep what a reply says. */
                replies: {
                    count: number;
                    automaticCount: number;
                    firstAt: string | null;
                };
                history: {
                    /**
                     * Format: date-time
                     * @description UTC timestamp, ISO 8601
                     */
                    at: string;
                    /** @enum {string} */
                    event: "drafted" | "edited" | "approved" | "sent" | "bounced" | "reply_label" | "followup_drafted" | "closed" | "reply_received" | "outcome_set" | "followup_approved" | "followup_sent" | "submitted" | "reply_dismissed";
                    /** @enum {string} */
                    by: "user" | "system" | "admin";
                    /** @enum {string} */
                    outcome?: "confirmed_erased" | "refused" | "needs_more_info" | "legal_reason_cited" | "no_answer_yet";
                }[];
            }[];
        };
        DraftOutcome: {
            /** @description Prefixed ULID (`ucm_` followed by 26 characters) */
            userCompanyId: string;
            /**
             * @description `created` and `existing`: an email request. `use_form`: the company takes requests through a web form, so the request holds a draft to copy and `formUrl` says where to paste it. `kept`: the user chose to keep this company, so no request is made. `blocked`: see `reason`.
             * @enum {string}
             */
            outcome: "created" | "existing" | "use_form" | "kept" | "blocked";
            /** @description Prefixed ULID (`req_` followed by 26 characters) */
            requestId?: string;
            /**
             * @description Why a request was not made, when `outcome` is `blocked`
             * @enum {string}
             */
            reason?: "company_excluded" | "must_keep" | "kept" | "no_contact" | "contact_bounced" | "contact_changed" | "contact_unreviewed" | "contact_stale" | "use_form" | "draft_integrity" | "draft_unsafe" | "send_disabled" | "real_send_blocked" | "send_permission_missing" | "not_found";
            /** @description A sentence for the person: why it was blocked, kept or needs the form. Makes no promise about deletion. */
            message?: string;
            /** Format: uri */
            formUrl?: string;
            /**
             * Format: uri
             * @description The company’s own account-deletion page, when it has one
             */
            selfServeUrl?: string;
        };
        ExcludedCompany: {
            /** @description Prefixed ULID (`ucm_` followed by 26 characters) */
            id: string;
            company: string;
            domain: string;
            /**
             * Format: date-time
             * @description When the user marked it "not mine"
             */
            markedAt: string;
        };
        ExcludedCompanyResponse: {
            company: components["schemas"]["ExcludedCompany"];
        };
        FollowupSendResponse: {
            followup: {
                sequence: number;
                /** @constant */
                status: "sent";
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                sentAt: string;
            };
            /**
             * @description `fake` in development and test: nothing left the machine
             * @enum {string}
             */
            delivery: "fake" | "real";
            /** @description Present when nothing really left the machine */
            notice?: string;
        };
        Inbox: {
            /** @description Prefixed ULID (`inb_` followed by 26 characters) */
            id: string;
            /** @description The connected Gmail address */
            email: string;
            /** @enum {string} */
            status: "connected" | "disconnected" | "error";
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            connectedAt: string;
            lastScanAt: string | null;
            /** @description Rescan this often, in hours; 0 is off. The default is 24. */
            autoResyncHours: 0 | 6 | 12 | 24;
            /** @description The one-time notice about automatic rescans has not been seen yet */
            autoResyncNoticePending: boolean;
        };
        InboxDisconnected: {
            /** @constant */
            status: "disconnected";
            /** @description False when Google could not be reached: the inbox is still disconnected here, so no further calls are made */
            revokedAtGoogle: boolean;
        };
        InboxList: {
            inboxes: components["schemas"]["Inbox"][];
        };
        InboxResponse: {
            inbox: components["schemas"]["Inbox"];
        };
        Me: {
            /** @description Prefixed ULID (`usr_` followed by 26 characters) */
            id: string;
            /** @description The sign-in address */
            email: string;
            name: string;
            /** @description Send this in the `x-csrf-token` header on every POST, PUT, PATCH and DELETE */
            csrfToken: string;
        };
        /** @description The success measures of PRD section 10. Counts only: no person, company, address or text. */
        MetricsReport: {
            /** @description Calendar date, YYYY-MM-DD */
            from: string;
            /** @description Inclusive */
            to: string;
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            generatedAt: string;
            /** @description People who signed up in the range, and how many of them have connected a Gmail. Target 60% or more */
            activation: {
                signedUp: number;
                connectedGmail: number;
                /** @description Between 0 and 1. Null when there is nothing to count yet */
                share: number | null;
            };
            /** @description People whose first request was sent in the range: the median time from their first inbox connection to that send. Target 15 minutes or less */
            timeToFirstRequest: {
                people: number;
                medianMinutes: number | null;
            };
            /** @description Requests sent in the range, per person who sent at least one. Target 3 or more */
            requestsPerUser: {
                requestsSent: number;
                people: number;
                average: number | null;
            };
            /** @description Requests sent in the range whose 30 days are over (bounced ones left out), and how many had a reply from a person, not an automatic one, within 30 days. Tracked, no target */
            replyRate: {
                requests: number;
                replied: number;
                /** @description Between 0 and 1. Null when there is nothing to count yet */
                share: number | null;
            };
            /** @description Requests sent in the range with an outcome the person reported, and how many of those say the company confirmed erasure. Tracked, no target */
            reportedErasureRate: {
                reported: number;
                confirmedErased: number;
                /** @description Between 0 and 1. Null when there is nothing to count yet */
                share: number | null;
            };
            /** @description Requests sent in the range with the person’s approval of that exact text recorded before the send. Must be 100% */
            approvalBeforeSend: {
                requestsSent: number;
                approvedFirst: number;
                /** @description Between 0 and 1. Null when there is nothing to count yet */
                share: number | null;
            };
            /** @description Requests sent in the range that the person edited before sending. Tracked */
            draftEditRate: {
                requestsSent: number;
                edited: number;
                /** @description Between 0 and 1. Null when there is nothing to count yet */
                share: number | null;
            };
            /** @description Requests counted above that went through the fake sender (development or test), not Gmail */
            sentByFakeSender: number;
        };
        PossibleReplyBody: {
            isReply: boolean;
        };
        /** @description RFC 9457 problem details. Some codes add fields: `use_form` adds `formUrl` and `selfServeUrl` (see ProblemUseForm), `draft_unsafe` adds `findings` (ProblemDraftUnsafe), `validation_failed` adds `errors` (ProblemValidation). */
        Problem: {
            /** @description `urn:erase:problem:<code>` */
            type: string;
            title: string;
            status: number;
            /**
             * @description A stable machine-readable code. Branch on this, not on `title` or `detail`.
             * @enum {string}
             */
            code: "validation_failed" | "malformed_request" | "idempotency_key_required" | "idempotency_key_invalid" | "unauthorized" | "forbidden" | "deletion_pending" | "not_found" | "undo_window_closed" | "not_pending_deletion" | "inbox_limit" | "inbox_not_connected" | "send_permission_missing" | "already_sent" | "approval_required" | "draft_changed" | "fictional_company" | "invalid_transition" | "not_a_form_request" | "followup_not_due" | "followup_limit_reached" | "request_not_closable" | "request_not_editable" | "send_in_progress" | "company_excluded" | "must_keep" | "kept" | "no_contact" | "contact_bounced" | "contact_changed" | "contact_unreviewed" | "contact_stale" | "use_form" | "draft_integrity" | "not_sent" | "draft_unsafe" | "idempotency_key_reuse" | "rate_limited" | "daily_cap_reached" | "internal_error" | "send_failed" | "send_outcome_unknown" | "auth_not_configured" | "encryption_not_configured" | "send_disabled" | "real_send_blocked" | "not_ready" | "ip_not_allowed" | "second_factor_required" | "totp_invalid" | "totp_locked" | "totp_already_enrolled" | "totp_not_enrolled" | "admin_exists" | "cannot_change_self" | "admin_not_configured" | "export_too_large";
            /** @description A sentence a person can act on. Never contains draft text, addresses or tokens. */
            detail?: string;
            /** @description The request path, without the query string */
            instance?: string;
            /** @description The `x-request-id` of this call, for support */
            requestId?: string;
        } & {
            [key: string]: unknown;
        };
        ProblemDraftUnsafe: {
            /** @description `urn:erase:problem:<code>` */
            type: string;
            title: string;
            status: number;
            /** @constant */
            code: "draft_unsafe";
            /** @description A sentence a person can act on. Never contains draft text, addresses or tokens. */
            detail?: string;
            /** @description The request path, without the query string */
            instance?: string;
            /** @description The `x-request-id` of this call, for support */
            requestId?: string;
            /** @description Kinds of problem found, never the text itself */
            findings: ("aadhaar" | "pan" | "passport" | "voter_id" | "gstin" | "card" | "open_placeholder")[];
        } & {
            [key: string]: unknown;
        };
        ProblemUseForm: {
            /** @description `urn:erase:problem:<code>` */
            type: string;
            title: string;
            status: number;
            /** @constant */
            code: "use_form";
            /** @description A sentence a person can act on. Never contains draft text, addresses or tokens. */
            detail?: string;
            /** @description The request path, without the query string */
            instance?: string;
            /** @description The `x-request-id` of this call, for support */
            requestId?: string;
            /**
             * Format: uri
             * @description The company’s web form. Copy the draft and submit it there.
             */
            formUrl: string;
            /**
             * Format: uri
             * @description The company’s own account-deletion page, if the catalog has one
             */
            selfServeUrl?: string;
        } & {
            [key: string]: unknown;
        };
        ProblemValidation: {
            /** @description `urn:erase:problem:<code>` */
            type: string;
            title: string;
            status: number;
            /** @constant */
            code: "validation_failed";
            /** @description A sentence a person can act on. Never contains draft text, addresses or tokens. */
            detail?: string;
            /** @description The request path, without the query string */
            instance?: string;
            /** @description The `x-request-id` of this call, for support */
            requestId?: string;
            /** @description Where and which rule failed. Submitted values are never echoed. */
            errors: {
                path: string;
                message: string;
            }[];
        } & {
            [key: string]: unknown;
        };
        /** @description One company’s record. Requests sent through Erase.me only; not a legal finding or a compliance rating. */
        RegistryCompany: {
            slug: string;
            name: string;
            /** @constant */
            enoughRequests: true;
            /** @description Counted requests behind every number here */
            basedOn: number;
            /** @description First day requests were sent on */
            from: string;
            /** @description Last day, inclusive */
            to: string;
            /** @description Median days from sending to the first reply from the company’s domain. Null when none replied */
            repliesInDays: number | null;
            /** @description Answers are reported by users and count only with a reply from the company’s domain (ADR 0011). Labels are in the methodology */
            shares: {
                /** @description Whole percent of `basedOn` */
                reportedErased: number;
                /** @description Whole percent of `basedOn` */
                reportedRefused: number;
                /** @description Whole percent of `basedOn` */
                reportedInfoRequested: number;
                /** @description Whole percent of `basedOn` */
                reportedLegalReason: number;
                /** @description Whole percent of `basedOn` */
                repliedNoAnswer: number;
                /** @description Whole percent of `basedOn` */
                noReply: number;
            };
            methodologyVersion: number;
        } | {
            slug: string;
            name: string;
            /**
             * @description Not enough requests yet: below the methodology’s thresholds, so no number at all
             * @constant
             */
            enoughRequests: false;
            methodologyVersion: number;
        };
        /** @description How companies respond to deletion requests sent through Erase.me. Counts only, never a person or a request. */
        RegistryLeaderboard: {
            methodologyVersion: number;
            /** @enum {string} */
            sort: "best" | "slowest" | "never";
            /** @description When the numbers were last recomputed. Null before the first run */
            refreshedAt: string | null;
            /** @description Only companies that meet the methodology’s thresholds */
            companies: {
                slug: string;
                name: string;
                /** @constant */
                enoughRequests: true;
                /** @description Counted requests behind every number here */
                basedOn: number;
                /** @description First day requests were sent on */
                from: string;
                /** @description Last day, inclusive */
                to: string;
                /** @description Median days from sending to the first reply from the company’s domain. Null when none replied */
                repliesInDays: number | null;
                /** @description Answers are reported by users and count only with a reply from the company’s domain (ADR 0011). Labels are in the methodology */
                shares: {
                    /** @description Whole percent of `basedOn` */
                    reportedErased: number;
                    /** @description Whole percent of `basedOn` */
                    reportedRefused: number;
                    /** @description Whole percent of `basedOn` */
                    reportedInfoRequested: number;
                    /** @description Whole percent of `basedOn` */
                    reportedLegalReason: number;
                    /** @description Whole percent of `basedOn` */
                    repliedNoAnswer: number;
                    /** @description Whole percent of `basedOn` */
                    noReply: number;
                };
            }[];
            /** @description Requests counted in no rate, across the registry: sent through a web form, or to an address that bounced */
            excluded: {
                webForm: number;
                bounced: number;
            };
        };
        /** @description How the public registry counts requests (PRD F9b). Requests sent through Erase.me only; never a compliance rating. */
        RegistryMethodology: {
            version: number;
            /** @description Calendar date, YYYY-MM-DD */
            effectiveFrom: string;
            title: string;
            /** @description Shown on every registry view */
            disclaimer: string;
            thresholds: {
                /** @description Counted requests a company needs before any rate is shown */
                minRequests: number;
                /** @description Different people those requests must come from */
                minDistinctUsers: number;
                /** @description The rolling window, by the day a request was sent */
                windowMonths: number;
                /** @description Days a company has to reply before a request counts as "no reply detected" */
                replyWindowDays: number;
            };
            /** @description When a reported answer counts (ADR 0011) */
            evidence: string;
            /** @description The public label for each kind of counted request */
            labels: {
                reported_erased: string;
                reported_refused: string;
                reported_info_requested: string;
                reported_legal_reason: string;
                replied_no_answer: string;
                no_reply: string;
            };
            definitions: string[];
            /** @description Requests counted in no rate. Their counts are shown with the numbers */
            exclusions: string[];
            limitations: string[];
            /** @description Every version so far, oldest first */
            history: {
                version: number;
                /** @description Calendar date, YYYY-MM-DD */
                effectiveFrom: string;
                change: string;
            }[];
        };
        RequestList: {
            requests: components["schemas"]["RequestListItem"][];
        };
        RequestListItem: {
            /** @description Prefixed ULID (`req_` followed by 26 characters) */
            id: string;
            /** @enum {string} */
            status: "drafted" | "approved" | "sent" | "reply_received" | "replied_deleted" | "replied_info_requested" | "replied_refused" | "replied_legal_reason" | "no_reply" | "closed" | "bounced";
            company: {
                name: string;
                mustKeep: boolean;
            };
            /** @description The company has a grievance contact on file */
            contactFound: boolean;
            /** @description Web form only: a message from the company domain waits for the person to confirm it */
            possibleReply: boolean;
            /** @description Web form only: 30 days since submitting with no confirmed reply */
            reminderDue: boolean;
            /**
             * @description `email`: sent from the person’s Gmail. `web_form`: the person pasted it into the company’s web form.
             * @enum {string}
             */
            channel: "email" | "web_form";
            /** @description What the person reported (never inferred). `no_answer_yet` while waiting. Null before the request is sent. */
            outcome: ("confirmed_erased" | "refused" | "needs_more_info" | "legal_reason_cited" | "no_answer_yet") | null;
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            createdAt: string;
            /**
             * Format: date-time
             * @description UTC timestamp, ISO 8601
             */
            updatedAt: string;
            sentAt: string | null;
            dueAt: string | null;
            /** @description Counts from message headers only. */
            replies: {
                /** @description Replies from a person found on the sent thread */
                count: number;
                /** @description Automatic replies. They do not change the status or stop the follow-up clock. */
                automaticCount: number;
            };
            /** @description Where the follow-up stands, so a list does not need a call per request. */
            followup: {
                /**
                 * @description The same as `followup.state` on the request view.
                 * @enum {string}
                 */
                state: "none" | "not_due" | "due" | "drafted" | "approved" | "sent" | "submitted";
                /** @description True when "Follow up?" can be offered */
                canCreate: boolean;
            };
        };
        RequestView: {
            request: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
                /** @enum {string} */
                status: "drafted" | "approved" | "sent" | "reply_received" | "replied_deleted" | "replied_info_requested" | "replied_refused" | "replied_legal_reason" | "no_reply" | "closed" | "bounced";
                /** @enum {string} */
                channel: "email" | "web_form";
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                createdAt: string;
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                updatedAt: string;
                sentAt: string | null;
                dueAt: string | null;
            };
            company: {
                /** @description Prefixed ULID (`cmp_` followed by 26 characters) */
                id: string;
                name: string;
                mustKeep: boolean;
                /** @description The draft carries the "may have to keep records" paragraph */
                mayKeepRecords: boolean;
                kept: boolean;
                selfServeUrl: string | null;
            };
            /** @description How the company takes requests. For `web_form` the draft is for copy and paste and cannot be sent by email. */
            contact: {
                /** @enum {string} */
                channel: "email" | "web_form";
                formUrl: string | null;
                sourceUrl: string | null;
                foundOn: string | null;
                reviewed: boolean;
                dueForCheck: boolean;
            };
            useForm: boolean;
            draft: {
                version: number;
                /** @description The verified grievance address, or the form URL for a web-form company. Fixed: it cannot be edited. */
                to: string;
                subject: string;
                body: string;
                /** @description sha256 (hex) of the recipient, subject and body of a draft, exactly as shown */
                hash: string;
                /** @enum {string} */
                createdBy: "template" | "ai" | "user";
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                createdAt: string;
            };
            /** @description True when the user has approved exactly this version of the draft */
            approved: boolean;
            events: {
                /** @enum {string} */
                type: "drafted" | "edited" | "approved" | "sent" | "bounced" | "reply_label" | "followup_drafted" | "closed" | "reply_received" | "outcome_set" | "followup_approved" | "followup_sent" | "submitted" | "reply_dismissed";
                /** @enum {string} */
                actor: "user" | "system" | "admin";
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                at: string;
                /** @description Codes and counts only: never draft text or addresses */
                payload: {
                    [key: string]: unknown;
                };
            }[];
            canSend: boolean;
            /**
             * @description What a send of this request would be for this account: `real` (an email from the person’s own Gmail), `test` (a labelled test send, nothing leaves the machine) or `unavailable`. Real needs the account on the owner’s allowlist (ADR 0020).
             * @enum {string}
             */
            sendMode: "real" | "test" | "unavailable";
            /** @description Everything stopping this draft from being approved or sent right now */
            blockers: {
                /** @enum {string} */
                code: "company_excluded" | "must_keep" | "kept" | "no_contact" | "contact_bounced" | "contact_changed" | "contact_unreviewed" | "contact_stale" | "use_form" | "draft_integrity" | "draft_unsafe" | "send_disabled" | "real_send_blocked" | "send_permission_missing";
                message: string;
                findings?: ("aadhaar" | "pan" | "passport" | "voter_id" | "gstin" | "card" | "open_placeholder")[];
                /** Format: uri */
                formUrl?: string;
            }[];
            /** @description Found from message headers only. Erase.me never reads or stores what a reply says; open it in Gmail. */
            replies: {
                /** @description Replies from a person that were found on the sent thread */
                count: number;
                /** @description Automatic replies (out of office and similar). They do not change the status or stop the follow-up clock. */
                automaticCount: number;
                firstAt: string | null;
                lastAt: string | null;
                /** @description Whether the first reply from a person came from the company’s own domain. Null until there is one. */
                senderMatch: ("company" | "other" | "unknown") | null;
            };
            /** @description What the person reports the company answered. Never inferred from a reply. `no_answer_yet` while waiting. Null before the request is sent, and after it bounced. */
            outcome: {
                /** @enum {string} */
                value: "confirmed_erased" | "refused" | "needs_more_info" | "legal_reason_cited" | "no_answer_yet";
                /** @description True when the person reported it. Always shown as "Reported by you", never as a verified fact. */
                setByUser: boolean;
                at: string | null;
            } | null;
            /** @description Web form only: a message from the company domain waiting for the person to confirm, from headers */
            possibleReply: {
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                receivedAt: string;
                senderDomain: string | null;
            } | null;
            /** @description Web form only: 30 days since submitting with no confirmed reply */
            reminderDue: boolean;
            /** @description True once the request is sent */
            canSetOutcome: boolean;
            /** @description True for a web-form request whose draft is ready: the person can say they pasted it into the form */
            canMarkSubmitted: boolean;
            /** @description The follow-up to a request that has had no reply by the follow-up day. One per request. An automatic reply does not stop the clock; a reply from a person or a reported outcome ends the wait. */
            followup: {
                /**
                 * @description `none`: no follow-up applies (not sent, a reply arrived, an outcome was reported, or follow-ups are off). `not_due`: waiting. `due`: "Follow up?" can be offered. Then `drafted`, `approved`, and `sent` (email) or `submitted` (web form, copied by the person).
                 * @enum {string}
                 */
                state: "none" | "not_due" | "due" | "drafted" | "approved" | "sent" | "submitted";
                /** @description When a follow-up becomes due. Null when none can be. */
                dueAt: string | null;
                /** @description How many more follow-ups this request may have */
                remaining: number;
                sequence: number | null;
                /** @description When it was sent, or when the person said they pasted it into the form */
                sentAt: string | null;
                /** @description The follow-up the person reviews and approves. The recipient is fixed: the same place as the first message. */
                draft: {
                    version: number;
                    to: string;
                    subject: string;
                    body: string;
                    /** @description sha256 (hex) of the recipient, subject and body of a draft, exactly as shown */
                    hash: string;
                    /** @enum {string} */
                    createdBy: "template" | "ai" | "user";
                    /**
                     * Format: date-time
                     * @description UTC timestamp, ISO 8601
                     */
                    createdAt: string;
                } | null;
                /** @description True when the person approved exactly this version of the follow-up */
                approved: boolean;
                /** @description True when "Follow up?" can be offered */
                canCreate: boolean;
                /** @description True for an approved email follow-up that nothing blocks */
                canSend: boolean;
                /** @description True for a web-form follow-up that is ready: copy it into the form, then say so. Nothing is sent. */
                canMarkSubmitted: boolean;
                /** @description Everything stopping this follow-up right now */
                blockers: {
                    /** @enum {string} */
                    code: "company_excluded" | "must_keep" | "kept" | "no_contact" | "contact_bounced" | "contact_changed" | "contact_unreviewed" | "contact_stale" | "use_form" | "draft_integrity" | "draft_unsafe" | "send_disabled" | "real_send_blocked" | "send_permission_missing";
                    message: string;
                    findings?: ("aadhaar" | "pan" | "passport" | "voter_id" | "gstin" | "card" | "open_placeholder")[];
                    /** Format: uri */
                    formUrl?: string;
                }[];
            };
        };
        Scan: {
            /** @description Prefixed ULID (`scn_` followed by 26 characters) */
            id: string;
            /** @description Prefixed ULID (`inb_` followed by 26 characters) */
            inboxId: string;
            /** @enum {string} */
            status: "queued" | "running" | "done" | "failed";
            progressPct: number;
            /** @description Companies shown to the user, not counting hidden or "not mine" ones */
            foundCount: number;
            startedAt: string | null;
            finishedAt: string | null;
            /** @description For a failed scan, for example `gmail_quota`, `gmail_auth`, `inbox_disconnected` */
            errorCode: string | null;
        };
        ScanLimits: {
            /** @description A scan stops after this many matching messages */
            maxMessages: number;
            /** @description Years of mail a scan reads, counted back from the scan; null reads the whole mailbox */
            windowYears: number | null;
        };
        ScanResponse: {
            scan: components["schemas"]["Scan"];
        };
        SendResponse: {
            request: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
                /** @constant */
                status: "sent";
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                sentAt: string;
                /**
                 * Format: date-time
                 * @description UTC timestamp, ISO 8601
                 */
                dueAt: string;
            };
            /**
             * @description `fake` in development and test: nothing left the machine
             * @enum {string}
             */
            delivery: "fake" | "real";
            /** @description Present when nothing really left the machine */
            notice?: string;
        };
        TotpEnrollment: {
            /** @description Base32. Shown once, for typing into the app by hand */
            secret: string;
            /**
             * Format: starts_with
             * @description Show this as a QR code
             */
            otpauthUri: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    listAdmins: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The staff list */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "admins": [
                     *         {
                     *           "id": "adm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "email": "owner@example.com",
                     *           "name": "Sample Owner",
                     *           "role": "owner",
                     *           "status": "active",
                     *           "secondFactor": "set_up",
                     *           "lastSignInAt": "2026-11-22T10:00:00.000Z",
                     *           "createdAt": "2026-11-20T09:30:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["AdminList"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    addAdmin: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "email": "operator@example.com",
                 *       "role": "operator"
                 *     }
                 */
                "application/json": {
                    /**
                     * Format: email
                     * @description Their Google account address
                     */
                    email: string;
                    /**
                     * @description `owner`: everything. `operator`: requests, companies, users masked. `support`: tickets and masked user lookup.
                     * @enum {string}
                     */
                    role: "owner" | "operator" | "support";
                };
            };
        };
        responses: {
            /** @description Added */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "admin": {
                     *         "id": "adm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "email": "operator@example.com",
                     *         "name": null,
                     *         "role": "operator",
                     *         "status": "active",
                     *         "secondFactor": "not_set_up",
                     *         "lastSignInAt": null,
                     *         "createdAt": "2026-11-20T09:30:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AdminResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Already on the list */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    updateAdmin: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`adm_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "role": "support"
                 *     }
                 */
                "application/json": {
                    /**
                     * @description `owner`: everything. `operator`: requests, companies, users masked. `support`: tickets and masked user lookup.
                     * @enum {string}
                     */
                    role?: "owner" | "operator" | "support";
                    /**
                     * @description `disabled` ends their sessions at once and stops them signing in
                     * @enum {string}
                     */
                    status?: "active" | "disabled";
                    /**
                     * @description Clears their authenticator (a lost phone) and ends their sessions. They set it up again at the next sign-in.
                     * @constant
                     */
                    resetSecondFactor?: true;
                };
            };
        };
        responses: {
            /** @description Changed */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "admin": {
                     *         "id": "adm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "email": "owner@example.com",
                     *         "name": "Sample Owner",
                     *         "role": "support",
                     *         "status": "active",
                     *         "secondFactor": "set_up",
                     *         "lastSignInAt": "2026-11-22T10:00:00.000Z",
                     *         "createdAt": "2026-11-20T09:30:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AdminResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such staff member */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Your own access */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listAuditLog: {
        parameters: {
            query?: {
                limit?: number;
                /** @description Prefixed ULID (`aud_` followed by 26 characters) */
                before?: string;
                actorType?: "user" | "system" | "admin";
                actorId?: string;
                action?: string;
                targetType?: string;
                targetId?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description A page of entries */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "entries": [
                     *         {
                     *           "id": "aud_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "at": "2026-11-20T09:30:00.000Z",
                     *           "actorType": "admin",
                     *           "actorId": "adm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "role": "owner",
                     *           "action": "admin.audit.viewed",
                     *           "targetType": null,
                     *           "targetId": null,
                     *           "reason": null,
                     *           "ip": "203.0.113.7",
                     *           "requestId": "00000000-0000-4000-8000-000000000000"
                     *         }
                     *       ],
                     *       "nextBefore": null
                     *     }
                     */
                    "application/json": components["schemas"]["AuditPage"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    exportAuditLog: {
        parameters: {
            query?: {
                /** @description First day to include (UTC). Defaults to 29 days before `to`, so the export covers 30 days */
                from?: string;
                /** @description Last day to include (UTC). Defaults to today */
                to?: string;
                actorType?: "user" | "system" | "admin";
                actorId?: string;
                action?: string;
                targetType?: string;
                targetId?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The CSV file, as an attachment named `erase-me-audit-<from>-to-<to>.csv` */
            200: {
                headers: {
                    /** @description `attachment` with the file name */
                    "Content-Disposition"?: string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example id,at,actorType,actorId,role,action,targetType,targetId,reason,ip,requestId
                     *     aud_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA,2026-11-20T09:30:00.000Z,admin,adm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA,owner,admin.audit.exported,,,2026-11-15 to 2026-12-14,203.0.113.7,00000000-0000-4000-8000-000000000000
                     */
                    "text/csv": string;
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description More entries than one export holds */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    finishAdminGoogleAuth: {
        parameters: {
            query?: {
                code?: string;
                state?: string;
                error?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Redirect to the admin app */
            302: {
                headers: {
                    /** @description Where the browser goes next */
                    Location?: string;
                    /** @description The `erase_oauth_state` cookie (start, connect) or the `erase_session` cookie (after sign-in); for admin, `erase_admin_oauth_state` and the admin cookie */
                    "Set-Cookie"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Admin sign-in is not configured */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    startAdminSignIn: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Redirect to Google */
            302: {
                headers: {
                    /** @description Where the browser goes next */
                    Location?: string;
                    /** @description The `erase_oauth_state` cookie (start, connect) or the `erase_session` cookie (after sign-in); for admin, `erase_admin_oauth_state` and the admin cookie */
                    "Set-Cookie"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Admin sign-in is not configured */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    adminLogout: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Signed out */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    enrollAdminTotp: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The secret, once */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "secret": "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP",
                     *       "otpauthUri": "otpauth://totp/Erase.me%20admin%3Aowner%40example.com?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Erase.me+admin&algorithm=SHA1&digits=6&period=30"
                     *     }
                     */
                    "application/json": components["schemas"]["TotpEnrollment"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Already set up, or the session already passed the second factor */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Token encryption is not configured */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    verifyAdminTotp: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "code": "123456"
                 *     }
                 */
                "application/json": {
                    /** @description The six digits the authenticator app shows now */
                    code: string;
                };
            };
        };
        responses: {
            /** @description Signed in */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "stage": "active",
                     *       "expiresAt": "2026-11-20T17:30:00.000Z"
                     *     }
                     */
                    "application/json": components["schemas"]["AdminSignedIn"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in, or too many wrong codes */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not set up yet, or already signed in */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Wrong code */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Token encryption is not configured */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getContactDemand: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The demand queue */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "refreshedAt": "2026-11-20T09:30:00.000Z",
                     *       "domains": [
                     *         {
                     *           "domain": "example.com",
                     *           "holders": 7
                     *         }
                     *       ],
                     *       "fewerThanFive": 12
                     *     }
                     */
                    "application/json": components["schemas"]["AdminContactDemand"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listFoundContacts: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Found contacts, newest first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "contacts": [
                     *         {
                     *           "id": "cct_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "company": {
                     *             "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *             "name": "Sample Shop",
                     *             "domain": "example.com"
                     *           },
                     *           "channel": "email",
                     *           "value": "grievance@example.com",
                     *           "sourceUrl": "https://example.com/privacy-policy",
                     *           "snippet": "Grievance Officer: write to grievance@example.com within 30 days.",
                     *           "status": "auto_found",
                     *           "foundBy": "discovery",
                     *           "foundAt": "2026-11-20T09:30:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["AdminFoundContacts"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getAdminMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The staff member */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "adm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *       "email": "owner@example.com",
                     *       "name": "Sample Owner",
                     *       "role": "owner",
                     *       "stage": "active",
                     *       "secondFactor": "set_up",
                     *       "expiresAt": "2026-11-20T17:30:00.000Z",
                     *       "csrfToken": "example-admin-csrf-not-a-real-token"
                     *     }
                     */
                    "application/json": components["schemas"]["AdminMe"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getMetrics: {
        parameters: {
            query?: {
                /** @description First day to count (UTC). Defaults to 29 days before `to`, so the report covers 30 days */
                from?: string;
                /** @description Last day to count (UTC). Defaults to today */
                to?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The measures */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "from": "2026-11-15",
                     *       "to": "2026-12-14",
                     *       "generatedAt": "2026-11-20T09:30:00.000Z",
                     *       "activation": {
                     *         "signedUp": 12,
                     *         "connectedGmail": 9,
                     *         "share": 0.75
                     *       },
                     *       "timeToFirstRequest": {
                     *         "people": 7,
                     *         "medianMinutes": 11.5
                     *       },
                     *       "requestsPerUser": {
                     *         "requestsSent": 25,
                     *         "people": 7,
                     *         "average": 3.57
                     *       },
                     *       "replyRate": {
                     *         "requests": 10,
                     *         "replied": 4,
                     *         "share": 0.4
                     *       },
                     *       "reportedErasureRate": {
                     *         "reported": 5,
                     *         "confirmedErased": 2,
                     *         "share": 0.4
                     *       },
                     *       "approvalBeforeSend": {
                     *         "requestsSent": 25,
                     *         "approvedFirst": 25,
                     *         "share": 1
                     *       },
                     *       "draftEditRate": {
                     *         "requestsSent": 25,
                     *         "edited": 6,
                     *         "share": 0.24
                     *       },
                     *       "sentByFakeSender": 0
                     *     }
                     */
                    "application/json": components["schemas"]["MetricsReport"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getAdminOperations: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operations */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "generatedAt": "2026-11-20T09:30:00.000Z",
                     *       "scans": {
                     *         "done": 8,
                     *         "failed": 1
                     *       },
                     *       "inboxes": {
                     *         "connected": 9,
                     *         "disconnected": 2
                     *       },
                     *       "jobs": [
                     *         {
                     *           "task": "purge_sessions",
                     *           "lastRunAt": "2026-11-20T09:30:00.000Z",
                     *           "dryRun": false,
                     *           "counts": {
                     *             "deleted": 3
                     *           }
                     *         }
                     *       ],
                     *       "registryRefreshedAt": "2026-11-20T09:30:00.000Z",
                     *       "contacts": {
                     *         "demandRefreshedAt": "2026-11-20T09:30:00.000Z",
                     *         "domainsQueued": 14,
                     *         "discoveryEnabled": false,
                     *         "lastDiscoveryAt": null,
                     *         "awaitingReview": 3
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AdminOperations"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getAdminOverview: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The overview */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "generatedAt": "2026-11-20T09:30:00.000Z",
                     *       "people": {
                     *         "total": 12,
                     *         "active": 11,
                     *         "deleting": 1,
                     *         "withInbox": 9
                     *       },
                     *       "requests": {
                     *         "drafted": 4,
                     *         "sent": 6,
                     *         "replied_deleted": 2
                     *       },
                     *       "attention": {
                     *         "pastDueNoReply": 1,
                     *         "replyNeedsOutcome": 2,
                     *         "approvedNotSent": 0,
                     *         "bounced": 1,
                     *         "inboxErrors": 0,
                     *         "failedScans": 0,
                     *         "contactsToReview": 3
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AdminOverview"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listAdminRequests: {
        parameters: {
            query?: {
                status?: "drafted" | "approved" | "sent" | "reply_received" | "replied_deleted" | "replied_info_requested" | "replied_refused" | "replied_legal_reason" | "no_reply" | "closed" | "bounced";
                /** @description `nextBefore` from the previous page */
                before?: string;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description A page of requests */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requests": [
                     *         {
                     *           "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "userId": "usr_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "company": "Sample Shop",
                     *           "channel": "email",
                     *           "status": "sent",
                     *           "createdAt": "2026-11-20T09:30:00.000Z",
                     *           "sentAt": "2026-11-20T09:30:00.000Z",
                     *           "dueAt": "2026-12-20T09:30:00.000Z",
                     *           "followupsSent": 0
                     *         }
                     *       ],
                     *       "nextBefore": null
                     *     }
                     */
                    "application/json": components["schemas"]["AdminRequestPage"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    lookUpUser: {
        parameters: {
            query: {
                /** @description The exact sign-in or inbox address. It is not written to the audit log. */
                email: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Who matched, masked */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "users": [
                     *         {
                     *           "id": "usr_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "email": "n***@e***.com",
                     *           "status": "active",
                     *           "createdAt": "2026-11-20T09:30:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["AdminUserLookup"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getAdminUser: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`usr_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The person */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "usr_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *       "email": "n***@e***.com",
                     *       "masked": true,
                     *       "revealedUntil": null,
                     *       "status": "active",
                     *       "createdAt": "2026-11-20T09:30:00.000Z",
                     *       "deletionDueAt": null,
                     *       "inboxes": [
                     *         {
                     *           "id": "inb_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "email": "n***@e***.com",
                     *           "status": "connected",
                     *           "connectedAt": "2026-11-20T09:30:00.000Z",
                     *           "lastScanAt": "2026-11-20T09:30:00.000Z"
                     *         }
                     *       ],
                     *       "companies": {
                     *         "active": 18,
                     *         "requested": 3
                     *       },
                     *       "requests": {
                     *         "drafted": 1,
                     *         "sent": 2
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AdminUserDetail"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such person */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    revealAdminUser: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`usr_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "reason": "Support ticket about a missing inbox"
                 *     }
                 */
                "application/json": {
                    /** @description Why the addresses are needed, for example a support ticket. Kept in the audit log. */
                    reason: string;
                };
            };
        };
        responses: {
            /** @description The person, unmasked until `revealedUntil` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "usr_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *       "email": "sample.person@example.com",
                     *       "masked": false,
                     *       "revealedUntil": "2026-11-20T09:40:00.000Z",
                     *       "status": "active",
                     *       "createdAt": "2026-11-20T09:30:00.000Z",
                     *       "deletionDueAt": null,
                     *       "inboxes": [
                     *         {
                     *           "id": "inb_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "email": "sample.person@example.com",
                     *           "status": "connected",
                     *           "connectedAt": "2026-11-20T09:30:00.000Z",
                     *           "lastScanAt": "2026-11-20T09:30:00.000Z"
                     *         }
                     *       ],
                     *       "companies": {
                     *         "active": 18,
                     *         "requested": 3
                     *       },
                     *       "requests": {
                     *         "drafted": 1,
                     *         "sent": 2
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["AdminUserDetail"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in to admin */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Outside the IP allowlist, a missing CSRF token, the wrong role, or no second factor yet */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such person */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    finishGoogleAuth: {
        parameters: {
            query?: {
                code?: string;
                state?: string;
                error?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Redirect to the web app */
            302: {
                headers: {
                    /** @description Where the browser goes next */
                    Location?: string;
                    /** @description The `erase_oauth_state` cookie (start, connect) or the `erase_session` cookie (after sign-in); for admin, `erase_admin_oauth_state` and the admin cookie */
                    "Set-Cookie"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Token encryption is not configured (inbox connect only) */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    startSignIn: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Redirect to Google */
            302: {
                headers: {
                    /** @description Where the browser goes next */
                    Location?: string;
                    /** @description The `erase_oauth_state` cookie (start, connect) or the `erase_session` cookie (after sign-in); for admin, `erase_admin_oauth_state` and the admin cookie */
                    "Set-Cookie"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Google sign-in is not configured */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    logout: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Signed out */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listCompanies: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Detected companies, likely ones first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "companies": [
                     *         {
                     *           "newSinceLastScan": false,
                     *           "contact": {
                     *             "channel": "email",
                     *             "email": "privacy@example.com",
                     *             "formUrl": null,
                     *             "sourceUrl": "https://example.com/privacy",
                     *             "foundOn": "2026-11-01",
                     *             "reviewed": true,
                     *             "dueForCheck": false
                     *           },
                     *           "id": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "company": "Sample Shop",
                     *           "domain": "sampleshop.example",
                     *           "firstSeen": "2025-01-11",
                     *           "lastSeen": "2026-11-18",
                     *           "signals": [
                     *             "receipt",
                     *             "welcome"
                     *           ],
                     *           "confidence": "high",
                     *           "mustKeep": false,
                     *           "mayKeepRecords": false,
                     *           "category": "ecommerce",
                     *           "selfServeUrl": "https://example.com/account/delete",
                     *           "kept": false,
                     *           "activity": "looks_in_use",
                     *           "openRequest": null
                     *         }
                     *       ],
                     *       "excluded": [
                     *         {
                     *           "id": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "company": "Sample Shop",
                     *           "domain": "shop.example",
                     *           "markedAt": "2026-11-22T10:00:00.000Z"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["CompanyList"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Deletion is pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    keepCompany: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`ucm_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Kept */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "company": {
                     *         "newSinceLastScan": false,
                     *         "contact": {
                     *           "channel": "email",
                     *           "email": "privacy@example.com",
                     *           "formUrl": null,
                     *           "sourceUrl": "https://example.com/privacy",
                     *           "foundOn": "2026-11-01",
                     *           "reviewed": true,
                     *           "dueForCheck": false
                     *         },
                     *         "id": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "company": "Sample Shop",
                     *         "domain": "sampleshop.example",
                     *         "firstSeen": "2025-01-11",
                     *         "lastSeen": "2026-11-18",
                     *         "signals": [
                     *           "receipt",
                     *           "welcome"
                     *         ],
                     *         "confidence": "high",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "category": "ecommerce",
                     *         "selfServeUrl": "https://example.com/account/delete",
                     *         "kept": true,
                     *         "activity": "looks_in_use",
                     *         "openRequest": null
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["CompanyResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such company for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Keeping makes no sense for this company */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    unkeepCompany: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`ucm_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No longer kept */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "company": {
                     *         "newSinceLastScan": false,
                     *         "contact": {
                     *           "channel": "email",
                     *           "email": "privacy@example.com",
                     *           "formUrl": null,
                     *           "sourceUrl": "https://example.com/privacy",
                     *           "foundOn": "2026-11-01",
                     *           "reviewed": true,
                     *           "dueForCheck": false
                     *         },
                     *         "id": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "company": "Sample Shop",
                     *         "domain": "sampleshop.example",
                     *         "firstSeen": "2025-01-11",
                     *         "lastSeen": "2026-11-18",
                     *         "signals": [
                     *           "receipt",
                     *           "welcome"
                     *         ],
                     *         "confidence": "high",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "category": "ecommerce",
                     *         "selfServeUrl": "https://example.com/account/delete",
                     *         "kept": false,
                     *         "activity": "looks_in_use",
                     *         "openRequest": null
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["CompanyResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such company for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not applicable to this company */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    markCompanyNotMine: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`ucm_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Marked as not mine */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "company": {
                     *         "id": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "company": "Sample Shop",
                     *         "domain": "shop.example",
                     *         "markedAt": "2026-11-22T10:00:00.000Z"
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["ExcludedCompanyResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such company for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description It cannot be marked now */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    undoCompanyNotMine: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`ucm_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Back in the list */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "company": {
                     *         "newSinceLastScan": false,
                     *         "contact": {
                     *           "channel": "email",
                     *           "email": "privacy@example.com",
                     *           "formUrl": null,
                     *           "sourceUrl": "https://example.com/privacy",
                     *           "foundOn": "2026-11-01",
                     *           "reviewed": true,
                     *           "dueForCheck": false
                     *         },
                     *         "id": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "company": "Sample Shop",
                     *         "domain": "sampleshop.example",
                     *         "firstSeen": "2025-01-11",
                     *         "lastSeen": "2026-11-18",
                     *         "signals": [
                     *           "receipt",
                     *           "welcome"
                     *         ],
                     *         "confidence": "high",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "category": "ecommerce",
                     *         "selfServeUrl": "https://example.com/account/delete",
                     *         "kept": false,
                     *         "activity": "looks_in_use",
                     *         "openRequest": null
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["CompanyResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such company for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    listInboxes: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Inboxes, oldest first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "inboxes": [
                     *         {
                     *           "id": "inb_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "email": "asha.mail@example.com",
                     *           "status": "connected",
                     *           "connectedAt": "2026-11-20T09:30:00.000Z",
                     *           "lastScanAt": "2026-11-22T10:00:00.000Z",
                     *           "autoResyncHours": 24,
                     *           "autoResyncNoticePending": false
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["InboxList"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Deletion is pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    startInboxConnect: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Where to send the browser */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "authorizationUrl": "https://accounts.google.com/o/oauth2/v2/auth?client_id=example&state=example"
                     *     }
                     */
                    "application/json": components["schemas"]["ConnectStart"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Inbox limit reached */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    disconnectInbox: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`inb_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Disconnected */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "status": "disconnected",
                     *       "revokedAtGoogle": true
                     *     }
                     */
                    "application/json": components["schemas"]["InboxDisconnected"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such inbox */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    setInboxAutoResync: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`inb_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "hours": 12
                 *     }
                 */
                "application/json": {
                    hours: 0 | 6 | 12 | 24;
                };
            };
        };
        responses: {
            /** @description The inbox */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "inbox": {
                     *         "id": "inb_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "email": "asha.mail@example.com",
                     *         "status": "connected",
                     *         "connectedAt": "2026-11-20T09:30:00.000Z",
                     *         "lastScanAt": "2026-11-22T10:00:00.000Z",
                     *         "autoResyncHours": 12,
                     *         "autoResyncNoticePending": false
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["InboxResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such inbox for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    dismissAutoResyncNotice: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`inb_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The inbox */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "inbox": {
                     *         "id": "inb_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "email": "asha.mail@example.com",
                     *         "status": "connected",
                     *         "connectedAt": "2026-11-20T09:30:00.000Z",
                     *         "lastScanAt": "2026-11-22T10:00:00.000Z",
                     *         "autoResyncHours": 24,
                     *         "autoResyncNoticePending": false
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["InboxResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such inbox for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getScan: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`inb_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The latest scan */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "scan": {
                     *         "id": "scn_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "inboxId": "inb_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "done",
                     *         "progressPct": 100,
                     *         "foundCount": 28,
                     *         "startedAt": "2026-11-20T09:30:00.000Z",
                     *         "finishedAt": "2026-11-22T10:00:00.000Z",
                     *         "errorCode": null
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["ScanResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Deletion is pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such inbox, or no scan yet */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    startScan: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`inb_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description A scan is already running */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "scan": {
                     *         "id": "scn_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "inboxId": "inb_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "running",
                     *         "progressPct": 40,
                     *         "foundCount": 12,
                     *         "startedAt": "2026-11-22T10:00:00.000Z",
                     *         "finishedAt": null,
                     *         "errorCode": null
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["ScanResponse"];
                };
            };
            /** @description Scan started */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "scan": {
                     *         "id": "scn_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "inboxId": "inb_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "queued",
                     *         "progressPct": 0,
                     *         "foundCount": 0,
                     *         "startedAt": null,
                     *         "finishedAt": null,
                     *         "errorCode": null
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["ScanResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such inbox */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The inbox is not connected */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The user */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "id": "usr_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *       "email": "asha@example.com",
                     *       "name": "Asha Rao",
                     *       "csrfToken": "example-csrf-token-not-a-real-token"
                     *     }
                     */
                    "application/json": components["schemas"]["Me"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Deletion is pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    deleteMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Deletion asked for */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "status": "deleting",
                     *       "requestedAt": "2026-11-20T09:30:00.000Z",
                     *       "deleteAfter": "2026-11-27T09:30:00.000Z",
                     *       "canUndo": true,
                     *       "paused": true,
                     *       "googleAccess": {
                     *         "notRevoked": 0,
                     *         "message": null
                     *       },
                     *       "gmailCopies": "Copies of the requests you sent stay in your own Gmail. Erase.me does not delete them.",
                     *       "notice": "Your data will be removed after the undo period. Reply checks, follow-ups and sending are paused until then."
                     *     }
                     */
                    "application/json": components["schemas"]["AccountDeletion"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, or a request from another origin */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getDeletion: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The state of deletion */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "status": "deleting",
                     *       "requestedAt": "2026-11-20T09:30:00.000Z",
                     *       "deleteAfter": "2026-11-27T09:30:00.000Z",
                     *       "canUndo": true,
                     *       "paused": true,
                     *       "googleAccess": {
                     *         "notRevoked": 0,
                     *         "message": null
                     *       },
                     *       "gmailCopies": "Copies of the requests you sent stay in your own Gmail. Erase.me does not delete them.",
                     *       "notice": "Your data will be removed after the undo period. Reply checks, follow-ups and sending are paused until then."
                     *     }
                     */
                    "application/json": components["schemas"]["AccountDeletion"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    deleteNow: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Deleted, or being deleted */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "status": "deleted",
                     *       "requestedAt": "2026-11-20T09:30:00.000Z",
                     *       "deleteAfter": "2026-11-20T09:30:00.000Z",
                     *       "canUndo": false,
                     *       "paused": true,
                     *       "googleAccess": {
                     *         "notRevoked": 0,
                     *         "message": null
                     *       },
                     *       "gmailCopies": "Copies of the requests you sent stay in your own Gmail. Erase.me does not delete them.",
                     *       "notice": "Your data will be removed after the undo period. Reply checks, follow-ups and sending are paused until then."
                     *     }
                     */
                    "application/json": components["schemas"]["AccountDeletion"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, or a request from another origin */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    undoDeletion: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Deletion cancelled */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "status": "active",
                     *       "requestedAt": null,
                     *       "deleteAfter": null,
                     *       "canUndo": false,
                     *       "paused": false,
                     *       "googleAccess": {
                     *         "notRevoked": 0,
                     *         "message": null
                     *       },
                     *       "gmailCopies": "Copies of the requests you sent stay in your own Gmail. Erase.me does not delete them.",
                     *       "notice": "Your data will be removed after the undo period. Reply checks, follow-ups and sending are paused until then."
                     *     }
                     */
                    "application/json": components["schemas"]["AccountDeletion"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, or a request from another origin */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Nothing to undo, or the undo period is over */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    exportMyData: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The file */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "format": "erase-me-data",
                     *       "version": 1,
                     *       "generatedAt": "2026-11-30T10:00:00.000Z",
                     *       "about": "The companies Erase.me found for you and the requests you made through it, as Erase.me holds them. It does not include the mail in your Gmail: Erase.me never keeps email bodies, and copies of the requests you sent stay in your own Gmail.",
                     *       "companies": [
                     *         {
                     *           "name": "Example Shop",
                     *           "domains": [
                     *             "shop.example"
                     *           ],
                     *           "category": "ecommerce",
                     *           "firstSeen": "2025-03-02T08:00:00.000Z",
                     *           "lastSeen": "2026-11-18T08:00:00.000Z",
                     *           "signals": [
                     *             "welcome",
                     *             "receipt"
                     *           ],
                     *           "status": "requested",
                     *           "keptAt": null
                     *         }
                     *       ],
                     *       "requests": [
                     *         {
                     *           "company": "Example Shop",
                     *           "channel": "email",
                     *           "status": "replied_deleted",
                     *           "createdAt": "2026-11-20T09:30:00.000Z",
                     *           "sentAt": "2026-11-20T09:30:00.000Z",
                     *           "followupDueAt": "2026-12-20T09:30:00.000Z",
                     *           "outcome": "confirmed_erased",
                     *           "text": {
                     *             "approved": true,
                     *             "to": "privacy@example.com",
                     *             "subject": "Request to erase my personal data",
                     *             "body": "Dear Grievance Officer, ..."
                     *           },
                     *           "followups": [],
                     *           "replies": {
                     *             "count": 1,
                     *             "automaticCount": 0,
                     *             "firstAt": "2026-11-25T11:00:00.000Z"
                     *           },
                     *           "history": [
                     *             {
                     *               "at": "2026-11-20T09:30:00.000Z",
                     *               "event": "drafted",
                     *               "by": "system"
                     *             },
                     *             {
                     *               "at": "2026-11-20T09:30:00.000Z",
                     *               "event": "approved",
                     *               "by": "user"
                     *             },
                     *             {
                     *               "at": "2026-11-20T09:30:00.000Z",
                     *               "event": "sent",
                     *               "by": "user"
                     *             },
                     *             {
                     *               "at": "2026-11-25T11:00:00.000Z",
                     *               "event": "reply_received",
                     *               "by": "system"
                     *             },
                     *             {
                     *               "at": "2026-11-26T09:00:00.000Z",
                     *               "event": "outcome_set",
                     *               "by": "user",
                     *               "outcome": "confirmed_erased"
                     *             }
                     *           ]
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["DataExport"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Too many requests */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getRegistryCompany: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The record */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "slug": "sample-shop",
                     *       "name": "Sample Shop",
                     *       "enoughRequests": false,
                     *       "methodologyVersion": 1
                     *     }
                     */
                    "application/json": components["schemas"]["RegistryCompany"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such company */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getRegistryLeaderboard: {
        parameters: {
            query?: {
                /** @description `best`: the largest share with a reply, then the fastest. `slowest`: the longest median time to a reply. `never`: the largest share with no reply detected */
                sort?: "best" | "slowest" | "never";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The leaderboard */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "methodologyVersion": 1,
                     *       "sort": "best",
                     *       "refreshedAt": "2026-11-20T09:30:00.000Z",
                     *       "companies": [
                     *         {
                     *           "slug": "sample-shop",
                     *           "name": "Sample Shop",
                     *           "enoughRequests": true,
                     *           "basedOn": 23,
                     *           "from": "2025-11-21",
                     *           "to": "2026-11-20",
                     *           "repliesInDays": 6,
                     *           "shares": {
                     *             "reportedErased": 35,
                     *             "reportedRefused": 9,
                     *             "reportedInfoRequested": 13,
                     *             "reportedLegalReason": 4,
                     *             "repliedNoAnswer": 22,
                     *             "noReply": 17
                     *           }
                     *         }
                     *       ],
                     *       "excluded": {
                     *         "webForm": 4,
                     *         "bounced": 1
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RegistryLeaderboard"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getRegistryMethodology: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The methodology */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "version": 1,
                     *       "effectiveFrom": "2026-12-14",
                     *       "title": "How companies respond to deletion requests",
                     *       "disclaimer": "Based on requests sent through Erase.me. This is not a legal finding or a compliance rating.",
                     *       "thresholds": {
                     *         "minRequests": 10,
                     *         "minDistinctUsers": 5,
                     *         "windowMonths": 12,
                     *         "replyWindowDays": 30
                     *       },
                     *       "evidence": "A reported answer counts only when a reply from the company’s own domain was found on the request’s email thread, from the message headers. Automatic replies are not evidence. The text of a reply is never read for this.",
                     *       "labels": {
                     *         "reported_erased": "Reported erased · reported by users",
                     *         "reported_refused": "Reported refused · reported by users",
                     *         "reported_info_requested": "Reported: asked for more information · reported by users",
                     *         "reported_legal_reason": "Company cited a legal record-keeping reason · reported by users",
                     *         "replied_no_answer": "Replied, no answer reported",
                     *         "no_reply": "No reply detected after 30 days"
                     *       },
                     *       "definitions": [
                     *         "A request counts once it was approved and sent from the person’s own Gmail, and the company has had 30 days or has replied. Younger requests with no reply are in progress and count in no rate.",
                     *         "Replies in: the median number of days from sending to the first reply from the company’s domain.",
                     *         "Each share is of the counted requests, rounded to a whole percent, and is shown with the number of requests and the dates it covers.",
                     *         "A company is shown only with 10 or more counted requests from at least 5 different people in the last 12 months. Below that: not enough requests yet.",
                     *         "A report that the company cited a legal record-keeping reason has its own label and is never counted as a refusal."
                     *       ],
                     *       "exclusions": [
                     *         "Requests sent through a company’s web form: there is no email thread, so neither a reply nor silence can be detected.",
                     *         "Requests whose grievance address bounced: that is our failure, not the company’s.",
                     *         "Requests sent while testing Erase.me, which never reach a company."
                     *       ],
                     *       "limitations": [
                     *         "A self-selected sample: the numbers reflect people who use Erase.me, not all of a company’s customers.",
                     *         "Answers are what people reported, not facts about a company.",
                     *         "The DPDP Act’s provisions on the rights of data principals are not yet in force, so nothing here says a legal deadline was missed.",
                     *         "No person, request or email is ever published."
                     *       ],
                     *       "history": [
                     *         {
                     *           "version": 1,
                     *           "effectiveFrom": "2026-12-14",
                     *           "change": "First version."
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["RegistryMethodology"];
                };
            };
        };
    };
    listRequests: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Requests, most recently changed first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requests": [
                     *         {
                     *           "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "status": "drafted",
                     *           "company": {
                     *             "name": "Sample Shop",
                     *             "mustKeep": false
                     *           },
                     *           "contactFound": true,
                     *           "channel": "email",
                     *           "outcome": null,
                     *           "createdAt": "2026-11-22T10:00:00.000Z",
                     *           "updatedAt": "2026-11-22T10:00:00.000Z",
                     *           "sentAt": null,
                     *           "dueAt": null,
                     *           "replies": {
                     *             "count": 0,
                     *             "automaticCount": 0
                     *           },
                     *           "followup": {
                     *             "state": "none",
                     *             "canCreate": false
                     *           },
                     *           "possibleReply": false,
                     *           "reminderDue": false
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["RequestList"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Deletion is pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    createRequestDrafts: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "userCompanyIds": [
                 *         "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                 *         "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZB",
                 *         "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZC"
                 *       ]
                 *     }
                 */
                "application/json": {
                    userCompanyIds: string[];
                };
            };
        };
        responses: {
            /** @description One outcome per company */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "results": [
                     *         {
                     *           "userCompanyId": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "outcome": "created",
                     *           "requestId": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *           "selfServeUrl": "https://example.com/account/delete"
                     *         },
                     *         {
                     *           "userCompanyId": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZB",
                     *           "outcome": "use_form",
                     *           "requestId": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZB",
                     *           "formUrl": "https://example.com/privacy/request",
                     *           "message": "Sample Forms Co takes requests through a web form, so Erase.me cannot send this by email. Copy the draft into the form. It is shown here for that."
                     *         },
                     *         {
                     *           "userCompanyId": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZC",
                     *           "outcome": "kept",
                     *           "message": "You chose to keep Sample Shop, so Erase.me makes no request for it. Undo \"keep\" to continue."
                     *         },
                     *         {
                     *           "userCompanyId": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZD",
                     *           "outcome": "blocked",
                     *           "reason": "must_keep",
                     *           "message": "Sample Account Provider is needed to keep your account working, so Erase.me does not offer a deletion request for it. If you stop using it, you can close the account with the company directly."
                     *         },
                     *         {
                     *           "userCompanyId": "ucm_01J8Z3K9M2Q7R6T5V4W3X2Y1ZE",
                     *           "outcome": "blocked",
                     *           "reason": "no_contact",
                     *           "message": "We do not have a verified grievance contact for Sample Bank yet, so this request is blocked. We have noted it so the contact can be found. Nothing is sent without one."
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["CreateDraftsResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getRequest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The request */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "drafted",
                     *         "channel": "email",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": null,
                     *         "dueAt": null
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "email",
                     *         "formUrl": null,
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": false,
                     *       "draft": {
                     *         "version": 1,
                     *         "to": "grievance@example.com",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                     *         "createdBy": "template",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": false,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         }
                     *       ],
                     *       "canSend": false,
                     *       "sendMode": "test",
                     *       "blockers": [
                     *         {
                     *           "code": "draft_unsafe",
                     *           "message": "The text still has an [OPEN] placeholder. Replace it with the wording you want to send, or remove the line.",
                     *           "findings": [
                     *             "open_placeholder"
                     *           ]
                     *         }
                     *       ],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": null,
                     *       "canSetOutcome": false,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "none",
                     *         "dueAt": null,
                     *         "remaining": 1,
                     *         "sequence": null,
                     *         "sentAt": null,
                     *         "draft": null,
                     *         "approved": false,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": []
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Deletion is pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    approveRequest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "draftHash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23"
                 *     }
                 */
                "application/json": {
                    /** @description The hash of the version the user was shown */
                    draftHash: string;
                };
            };
        };
        responses: {
            /** @description Approved (or already approved) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "approved",
                     *         "channel": "email",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": null,
                     *         "dueAt": null
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "email",
                     *         "formUrl": null,
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": false,
                     *       "draft": {
                     *         "version": 1,
                     *         "to": "grievance@example.com",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                     *         "createdBy": "template",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": true,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         }
                     *       ],
                     *       "canSend": true,
                     *       "sendMode": "test",
                     *       "blockers": [],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": null,
                     *       "canSetOutcome": false,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "none",
                     *         "dueAt": null,
                     *         "remaining": 1,
                     *         "sequence": null,
                     *         "sentAt": null,
                     *         "draft": null,
                     *         "approved": false,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": []
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not approvable now */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The draft cannot be used yet */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    closeRequest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Closed */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "closed",
                     *         "channel": "email",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": null,
                     *         "dueAt": null
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "email",
                     *         "formUrl": null,
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": false,
                     *       "draft": {
                     *         "version": 1,
                     *         "to": "grievance@example.com",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                     *         "createdBy": "template",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": false,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         }
                     *       ],
                     *       "canSend": false,
                     *       "sendMode": "test",
                     *       "blockers": [
                     *         {
                     *           "code": "draft_unsafe",
                     *           "message": "The text still has an [OPEN] placeholder. Replace it with the wording you want to send, or remove the line.",
                     *           "findings": [
                     *             "open_placeholder"
                     *           ]
                     *         }
                     *       ],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": null,
                     *       "canSetOutcome": false,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "none",
                     *         "dueAt": null,
                     *         "remaining": 1,
                     *         "sequence": null,
                     *         "sentAt": null,
                     *         "draft": null,
                     *         "approved": false,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": []
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Cannot be closed now */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    editRequestDraft: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "baseHash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                 *       "subject": "Request to erase my personal data",
                 *       "body": "I would like to ask Sample Shop to erase the personal data it holds about me."
                 *     }
                 */
                "application/json": {
                    /** @description The hash of the version being edited. If it is no longer the latest the edit is refused (409 `draft_changed`). */
                    baseHash: string;
                    subject: string;
                    body: string;
                };
            };
        };
        responses: {
            /** @description The request with its new draft version */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "drafted",
                     *         "channel": "email",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": null,
                     *         "dueAt": null
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "email",
                     *         "formUrl": null,
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": false,
                     *       "draft": {
                     *         "version": 2,
                     *         "to": "grievance@example.com",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
                     *         "createdBy": "user",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": false,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         }
                     *       ],
                     *       "canSend": false,
                     *       "sendMode": "test",
                     *       "blockers": [
                     *         {
                     *           "code": "draft_unsafe",
                     *           "message": "The text still has an [OPEN] placeholder. Replace it with the wording you want to send, or remove the line.",
                     *           "findings": [
                     *             "open_placeholder"
                     *           ]
                     *         }
                     *       ],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": null,
                     *       "canSetOutcome": false,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "none",
                     *         "dueAt": null,
                     *         "remaining": 1,
                     *         "sequence": null,
                     *         "sentAt": null,
                     *         "draft": null,
                     *         "approved": false,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": []
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The draft cannot be edited now */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The text looks like it contains an ID number */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    createFollowup: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The request, with its follow-up draft */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "no_reply",
                     *         "channel": "email",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": "2026-11-22T10:00:00.000Z",
                     *         "dueAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "email",
                     *         "formUrl": null,
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": false,
                     *       "draft": {
                     *         "version": 1,
                     *         "to": "grievance@example.com",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                     *         "createdBy": "template",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": true,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         },
                     *         {
                     *           "type": "approved",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1
                     *           }
                     *         },
                     *         {
                     *           "type": "sent",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "delivery": "fake"
                     *           }
                     *         }
                     *       ],
                     *       "canSend": false,
                     *       "sendMode": "test",
                     *       "blockers": [],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": {
                     *         "value": "no_answer_yet",
                     *         "setByUser": false,
                     *         "at": null
                     *       },
                     *       "canSetOutcome": true,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "drafted",
                     *         "dueAt": "2026-11-22T10:00:00.000Z",
                     *         "remaining": 0,
                     *         "sequence": 1,
                     *         "sentAt": null,
                     *         "draft": {
                     *           "version": 1,
                     *           "to": "grievance@example.com",
                     *           "subject": "Re: Request to erase my personal data",
                     *           "body": "To the Grievance Officer, Sample Shop\n\nI am following up on my email of 22 November 2026, in which I asked about personal data that Sample Shop likely holds about me. I have not seen a reply yet. Messages can go astray, so I am writing again in case it did not reach the right person.\n\nMy details\nName: Asha Rao\nEmail address: asha.rao@example.com\n\nMy request\nMy request is the same as before: I would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a reply, even a short one, that tells me:\n1. whether you received my first message;\n2. whether the data has been erased, or when you expect to be able to tell me; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you have already replied, thank you. Please point me to your answer, as I may have missed it.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you for your time.\nAsha Rao",
                     *           "hash": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
                     *           "createdBy": "template",
                     *           "createdAt": "2026-11-22T10:00:00.000Z"
                     *         },
                     *         "approved": false,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": [
                     *           {
                     *             "code": "draft_unsafe",
                     *             "message": "The text still has an [OPEN] placeholder. Replace it with the wording you want to send, or remove the line.",
                     *             "findings": [
                     *               "open_placeholder"
                     *             ]
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No follow-up can be prepared now */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    approveFollowup: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "draftHash": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
                 *     }
                 */
                "application/json": {
                    /** @description The hash of the version the user was shown */
                    draftHash: string;
                };
            };
        };
        responses: {
            /** @description Approved (or already approved) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "no_reply",
                     *         "channel": "email",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": "2026-11-22T10:00:00.000Z",
                     *         "dueAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "email",
                     *         "formUrl": null,
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": false,
                     *       "draft": {
                     *         "version": 1,
                     *         "to": "grievance@example.com",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                     *         "createdBy": "template",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": true,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         },
                     *         {
                     *           "type": "approved",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1
                     *           }
                     *         },
                     *         {
                     *           "type": "sent",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "delivery": "fake"
                     *           }
                     *         }
                     *       ],
                     *       "canSend": false,
                     *       "sendMode": "test",
                     *       "blockers": [],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": {
                     *         "value": "no_answer_yet",
                     *         "setByUser": false,
                     *         "at": null
                     *       },
                     *       "canSetOutcome": true,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "approved",
                     *         "dueAt": "2026-11-22T10:00:00.000Z",
                     *         "remaining": 0,
                     *         "sequence": 1,
                     *         "sentAt": null,
                     *         "draft": {
                     *           "version": 1,
                     *           "to": "grievance@example.com",
                     *           "subject": "Re: Request to erase my personal data",
                     *           "body": "To the Grievance Officer, Sample Shop\n\nI am following up on my email of 22 November 2026, in which I asked about personal data that Sample Shop likely holds about me. I have not seen a reply yet. Messages can go astray, so I am writing again in case it did not reach the right person.\n\nMy details\nName: Asha Rao\nEmail address: asha.rao@example.com\n\nMy request\nMy request is the same as before: I would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a reply, even a short one, that tells me:\n1. whether you received my first message;\n2. whether the data has been erased, or when you expect to be able to tell me; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you have already replied, thank you. Please point me to your answer, as I may have missed it.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you for your time.\nAsha Rao",
                     *           "hash": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
                     *           "createdBy": "template",
                     *           "createdAt": "2026-11-22T10:00:00.000Z"
                     *         },
                     *         "approved": true,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": []
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No follow-up for this request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not approvable now */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The draft cannot be used yet */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    editFollowupDraft: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "baseHash": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
                 *       "subject": "Re: Request to erase my personal data",
                 *       "body": "I am following up on my email. I would be grateful for a short reply."
                 *     }
                 */
                "application/json": {
                    /** @description The hash of the version being edited. If it is no longer the latest the edit is refused (409 `draft_changed`). */
                    baseHash: string;
                    subject: string;
                    body: string;
                };
            };
        };
        responses: {
            /** @description The request with its new follow-up draft version */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "no_reply",
                     *         "channel": "email",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": "2026-11-22T10:00:00.000Z",
                     *         "dueAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "email",
                     *         "formUrl": null,
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": false,
                     *       "draft": {
                     *         "version": 1,
                     *         "to": "grievance@example.com",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                     *         "createdBy": "template",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": true,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         },
                     *         {
                     *           "type": "approved",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1
                     *           }
                     *         },
                     *         {
                     *           "type": "sent",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "delivery": "fake"
                     *           }
                     *         }
                     *       ],
                     *       "canSend": false,
                     *       "sendMode": "test",
                     *       "blockers": [],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": {
                     *         "value": "no_answer_yet",
                     *         "setByUser": false,
                     *         "at": null
                     *       },
                     *       "canSetOutcome": true,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "drafted",
                     *         "dueAt": "2026-11-22T10:00:00.000Z",
                     *         "remaining": 0,
                     *         "sequence": 1,
                     *         "sentAt": null,
                     *         "draft": {
                     *           "version": 1,
                     *           "to": "grievance@example.com",
                     *           "subject": "Re: Request to erase my personal data",
                     *           "body": "To the Grievance Officer, Sample Shop\n\nI am following up on my email of 22 November 2026, in which I asked about personal data that Sample Shop likely holds about me. I have not seen a reply yet. Messages can go astray, so I am writing again in case it did not reach the right person.\n\nMy details\nName: Asha Rao\nEmail address: asha.rao@example.com\n\nMy request\nMy request is the same as before: I would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a reply, even a short one, that tells me:\n1. whether you received my first message;\n2. whether the data has been erased, or when you expect to be able to tell me; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you have already replied, thank you. Please point me to your answer, as I may have missed it.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you for your time.\nAsha Rao",
                     *           "hash": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
                     *           "createdBy": "template",
                     *           "createdAt": "2026-11-22T10:00:00.000Z"
                     *         },
                     *         "approved": false,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": [
                     *           {
                     *             "code": "draft_unsafe",
                     *             "message": "The text still has an [OPEN] placeholder. Replace it with the wording you want to send, or remove the line.",
                     *             "findings": [
                     *               "open_placeholder"
                     *             ]
                     *           }
                     *         ]
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No follow-up for this request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The follow-up cannot be edited now */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The text looks like it contains an ID number */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    sendFollowup: {
        parameters: {
            query?: never;
            header: {
                /** @description A client-chosen key, 8 to 128 characters (letters, digits and . _ : -). Reuse the same key to retry the same send. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sent (or the stored answer for a repeated key) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "followup": {
                     *         "sequence": 1,
                     *         "status": "sent",
                     *         "sentAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "delivery": "fake",
                     *       "notice": "No email was sent. This is a development send to the fake sender."
                     *     }
                     */
                    "application/json": components["schemas"]["FollowupSendResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No follow-up for this request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not sendable now */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Unsafe draft, or a reused key */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Daily limit reached */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The message was not sent, or the outcome is unknown */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Sending is not available */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    markFollowupSubmitted: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "draftHash": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
                 *     }
                 */
                "application/json": {
                    /** @description The hash of the version the person copied into the form. If it is no longer the latest the call is refused (409 `draft_changed`). */
                    draftHash: string;
                };
            };
        };
        responses: {
            /** @description The request, with its follow-up marked as submitted (or already marked) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "no_reply",
                     *         "channel": "email",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": "2026-11-22T10:00:00.000Z",
                     *         "dueAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "email",
                     *         "formUrl": null,
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": false,
                     *       "draft": {
                     *         "version": 1,
                     *         "to": "grievance@example.com",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                     *         "createdBy": "template",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": true,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         },
                     *         {
                     *           "type": "approved",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1
                     *           }
                     *         },
                     *         {
                     *           "type": "sent",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "delivery": "fake"
                     *           }
                     *         }
                     *       ],
                     *       "canSend": false,
                     *       "sendMode": "test",
                     *       "blockers": [],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": {
                     *         "value": "no_answer_yet",
                     *         "setByUser": false,
                     *         "at": null
                     *       },
                     *       "canSetOutcome": true,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "submitted",
                     *         "dueAt": "2026-11-22T10:00:00.000Z",
                     *         "remaining": 0,
                     *         "sequence": 1,
                     *         "sentAt": "2026-11-22T10:00:00.000Z",
                     *         "draft": {
                     *           "version": 1,
                     *           "to": "grievance@example.com",
                     *           "subject": "Re: Request to erase my personal data",
                     *           "body": "To the Grievance Officer, Sample Shop\n\nI am following up on my email of 22 November 2026, in which I asked about personal data that Sample Shop likely holds about me. I have not seen a reply yet. Messages can go astray, so I am writing again in case it did not reach the right person.\n\nMy details\nName: Asha Rao\nEmail address: asha.rao@example.com\n\nMy request\nMy request is the same as before: I would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a reply, even a short one, that tells me:\n1. whether you received my first message;\n2. whether the data has been erased, or when you expect to be able to tell me; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you have already replied, thank you. Please point me to your answer, as I may have missed it.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you for your time.\nAsha Rao",
                     *           "hash": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
                     *           "createdBy": "template",
                     *           "createdAt": "2026-11-22T10:00:00.000Z"
                     *         },
                     *         "approved": false,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": []
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No follow-up for this request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Cannot be marked as submitted */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The draft cannot be used yet */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    setRequestOutcome: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "outcome": "refused"
                 *     }
                 */
                "application/json": {
                    /**
                     * @description What the company answered, as the person reports it. `no_answer_yet` takes it back.
                     * @enum {string}
                     */
                    outcome: "confirmed_erased" | "refused" | "needs_more_info" | "legal_reason_cited" | "no_answer_yet";
                };
            };
        };
        responses: {
            /** @description The request with the reported outcome */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "replied_refused",
                     *         "channel": "email",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": "2026-11-22T10:00:00.000Z",
                     *         "dueAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "email",
                     *         "formUrl": null,
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": false,
                     *       "draft": {
                     *         "version": 1,
                     *         "to": "grievance@example.com",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                     *         "createdBy": "template",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": true,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         },
                     *         {
                     *           "type": "approved",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1
                     *           }
                     *         },
                     *         {
                     *           "type": "sent",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "delivery": "fake"
                     *           }
                     *         },
                     *         {
                     *           "type": "outcome_set",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "from": "sent",
                     *             "to": "replied_refused",
                     *             "outcome": "refused"
                     *           }
                     *         }
                     *       ],
                     *       "canSend": false,
                     *       "sendMode": "test",
                     *       "blockers": [],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": {
                     *         "value": "refused",
                     *         "setByUser": true,
                     *         "at": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "canSetOutcome": true,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "none",
                     *         "dueAt": null,
                     *         "remaining": 1,
                     *         "sequence": null,
                     *         "sentAt": null,
                     *         "draft": null,
                     *         "approved": false,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": []
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description There is no outcome to report for this request yet */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    answerPossibleReply: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "isReply": true
                 *     }
                 */
                "application/json": {
                    isReply: boolean;
                };
            };
        };
        responses: {
            /** @description The request */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "drafted",
                     *         "channel": "email",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": null,
                     *         "dueAt": null
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "email",
                     *         "formUrl": null,
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": false,
                     *       "draft": {
                     *         "version": 1,
                     *         "to": "grievance@example.com",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                     *         "createdBy": "template",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": false,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         }
                     *       ],
                     *       "canSend": false,
                     *       "sendMode": "test",
                     *       "blockers": [
                     *         {
                     *           "code": "draft_unsafe",
                     *           "message": "The text still has an [OPEN] placeholder. Replace it with the wording you want to send, or remove the line.",
                     *           "findings": [
                     *             "open_placeholder"
                     *           ]
                     *         }
                     *       ],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": null,
                     *       "canSetOutcome": false,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "none",
                     *         "dueAt": null,
                     *         "remaining": 1,
                     *         "sequence": null,
                     *         "sentAt": null,
                     *         "draft": null,
                     *         "approved": false,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": []
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Nothing is waiting to be answered */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getRequestProofPack: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The PDF */
            200: {
                headers: {
                    /** @description `attachment` with the file name */
                    "Content-Disposition"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/pdf": string;
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Deletion is pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not sent yet */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    sendRequest: {
        parameters: {
            query?: never;
            header: {
                /** @description A client-chosen key, 8 to 128 characters (letters, digits and . _ : -). Reuse the same key to retry the same send. */
                "Idempotency-Key": string;
            };
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sent (or the stored answer for a repeated key) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "sent",
                     *         "sentAt": "2026-11-22T10:00:00.000Z",
                     *         "dueAt": "2026-12-22T10:00:00.000Z"
                     *       },
                     *       "delivery": "fake",
                     *       "notice": "No email was sent. This is a development send to the fake sender."
                     *     }
                     */
                    "application/json": components["schemas"]["SendResponse"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not sendable now */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Unsafe draft, or a reused key */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Daily limit reached */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The message was not sent, or the outcome is unknown */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Sending is not available */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    markRequestSubmitted: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Prefixed ULID (`req_` followed by 26 characters) */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "draftHash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23"
                 *     }
                 */
                "application/json": {
                    /** @description The hash of the version the person copied into the form. If it is no longer the latest the call is refused (409 `draft_changed`). */
                    draftHash: string;
                };
            };
        };
        responses: {
            /** @description The request, now sent (or already marked) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "request": {
                     *         "id": "req_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "status": "sent",
                     *         "channel": "web_form",
                     *         "createdAt": "2026-11-22T10:00:00.000Z",
                     *         "updatedAt": "2026-11-22T10:00:00.000Z",
                     *         "sentAt": "2026-11-22T10:00:00.000Z",
                     *         "dueAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "company": {
                     *         "id": "cmp_01J8Z3K9M2Q7R6T5V4W3X2Y1ZA",
                     *         "name": "Sample Shop",
                     *         "mustKeep": false,
                     *         "mayKeepRecords": false,
                     *         "kept": false,
                     *         "selfServeUrl": "https://example.com/account/delete"
                     *       },
                     *       "contact": {
                     *         "channel": "web_form",
                     *         "formUrl": "https://example.com/privacy/request",
                     *         "sourceUrl": "https://example.com/privacy",
                     *         "foundOn": "2026-01-01",
                     *         "reviewed": true,
                     *         "dueForCheck": false
                     *       },
                     *       "useForm": true,
                     *       "draft": {
                     *         "version": 1,
                     *         "to": "https://example.com/privacy/request",
                     *         "subject": "Request to erase my personal data",
                     *         "body": "To the Grievance Officer, Sample Shop\n\nI am writing to ask about personal data that Sample Shop likely holds about me.\n\nMy details\nName: Asha Rao\nEmail address: asha@example.com\n\nWhat I think you hold\nFrom emails that Sample Shop sent to this address, I think you likely hold an account or purchase record.\n\nMy request\nI would like to ask Sample Shop to erase the personal data it holds about me. I would be grateful for a written reply within 30 days that tells me:\n1. whether the data has been erased;\n2. if you keep any of it, what you keep, why, and for how long; and\n3. if you need anything from me to confirm who I am, what you need.\n\nIf you can, I would also appreciate a short summary of the personal data you hold about me.\n\nI understand that sections 11(1) and 12 of the Digital Personal Data Protection Act, 2023 give a Data Principal a right to a summary of the personal data a company holds and a right to ask for erasure, and that under section 12(3) erasure is expected unless the company needs to keep the data for the specified purpose or to comply with a law. I understand these rights are due to take effect in stages, from about May 2027. I am writing now so that this request is on record, and I ask you to treat it under those provisions as they apply to you, and under any process described in your privacy policy.\n\nI am sending this from the email address above. Please reply to it.\n\nThank you.\nAsha Rao",
                     *         "hash": "6a9952437dc57ba8bbd988602695fa10e1a5c311d165cfe06cebac9d83c50c23",
                     *         "createdBy": "template",
                     *         "createdAt": "2026-11-22T10:00:00.000Z"
                     *       },
                     *       "approved": true,
                     *       "events": [
                     *         {
                     *           "type": "drafted",
                     *           "actor": "system",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1,
                     *             "createdBy": "template"
                     *           }
                     *         },
                     *         {
                     *           "type": "approved",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1
                     *           }
                     *         },
                     *         {
                     *           "type": "submitted",
                     *           "actor": "user",
                     *           "at": "2026-11-22T10:00:00.000Z",
                     *           "payload": {
                     *             "version": 1
                     *           }
                     *         }
                     *       ],
                     *       "canSend": false,
                     *       "sendMode": "test",
                     *       "blockers": [],
                     *       "replies": {
                     *         "count": 0,
                     *         "automaticCount": 0,
                     *         "firstAt": null,
                     *         "lastAt": null,
                     *         "senderMatch": null
                     *       },
                     *       "outcome": {
                     *         "value": "no_answer_yet",
                     *         "setByUser": false,
                     *         "at": null
                     *       },
                     *       "canSetOutcome": true,
                     *       "possibleReply": null,
                     *       "reminderDue": false,
                     *       "canMarkSubmitted": false,
                     *       "followup": {
                     *         "state": "none",
                     *         "dueAt": null,
                     *         "remaining": 1,
                     *         "sequence": null,
                     *         "sentAt": null,
                     *         "draft": null,
                     *         "approved": false,
                     *         "canCreate": false,
                     *         "canSend": false,
                     *         "canMarkSubmitted": false,
                     *         "blockers": []
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["RequestView"];
                };
            };
            /** @description The request did not match the schema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Missing or wrong CSRF token, a request from another origin, or deletion pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description No such request for this user */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Cannot be marked as submitted */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description The draft cannot be used yet */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getScanLimits: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The limits */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "maxMessages": 50000,
                     *       "windowYears": null
                     *     }
                     */
                    "application/json": components["schemas"]["ScanLimits"];
                };
            };
            /** @description Not signed in */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Deletion is pending */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
}
