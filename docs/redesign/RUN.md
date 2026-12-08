# Run and review the redesign

Worktree: `CSS-VISTA`, branch `codex/css-vista-redesign`. The December release uses the repository’s existing GitHub main-to-Hostinger deployment.

## Frontend

Use Node 22 or 24 (the repository requires `>=22 <25`) and a working Python 3 command for the content/build audits.

```sh
npm ci
npm run dev
```

The application retains its native PHP/MySQL account system. A frontend-only Vite process can render public material; it cannot replace the account API. To connect Vite to a local native runtime:

```sh
CSSV_NATIVE_API_ORIGIN=http://127.0.0.1:4173 CSSV_SITE_ORIGIN=http://localhost:4173 npm run dev
```

In PowerShell, set those values through `$env:CSSV_NATIVE_API_ORIGIN` and `$env:CSSV_SITE_ORIGIN` before starting Vite. Never put database passwords or application secrets in `VITE_` variables.

## Complete local application

The Windows recheck used PHP 8.2.36, MariaDB 10.11.14, Node 22 and the disposable `cssvista_briefing_test` database, with synthetic `@example.invalid` accounts and private storage outside the repository. Install the core schema, including `batches` and `batch_registrations` for the owner directory. Use UTF-8 Python mode on Windows (`$env:PYTHONUTF8='1'`) for the editorial tests. The existing native CI setup is documented in [the browser tests](../../tests/browser/README.md) and [the account architecture](../hostinger-native-accounts.md). The [native CI workflow](../../.github/workflows/pro-foundations.yml) defines schema and fixture setup.

After native configuration and a completed build:

```sh
npm run build
php -S 127.0.0.1:4173 -t public tests/pro/router.php
```

In another terminal:

```sh
node tests/browser/redesign-server.mjs
```

This serves the built routes at `http://127.0.0.1:3018` and proxies native APIs and protected files to PHP. Native cookies remain Secure. For reliable programmatic account tests use local HTTPS: `tests/browser/redesign-https.mjs` accepts `CSSV_TLS_DIR` containing a local `key.pem` and `cert.pem`, `CSSV_UPSTREAM_PORT=3018`, and `CSSV_TEST_BROWSER_PORT=3446`. It requires the disposable CI environment and never targets a production database. Browser tests accept `CSSV_TEST_BROWSER_ORIGIN` and `CSSV_BROWSER_EXECUTABLE`.

The current review runtime is **https://127.0.0.1:3446**. Its certificate is local and self-signed. The existing synthetic `redesign-a@example.invalid` learner uses the test-only password `TEST ONLY native fixture password`. Do not use these fixtures in production. Registration also works against this disposable runtime.

## Verification

```sh
npm run typecheck
npm run lint
npm run build
npm run test:all
node --test tests/redesign/journey.test.ts tests/redesign/free.test.mjs tests/consultations.test.ts tests/notesLibrary.test.ts
```

Run build-dependent browser tests after the build finishes. Load the disposable native environment, set `CSSV_TEST_BROWSER_ORIGIN=https://127.0.0.1:3446`, and set `CSSV_BROWSER_EXECUTABLE` to your Chromium executable.

```sh
php tests/current-affairs/setup.php user redesign-a@example.invalid
php tests/current-affairs/setup.php user redesign-b@example.invalid
php tests/redesign/seed-briefing.php
node tests/browser/redesign-readers.mjs
node tests/browser/redesign-native.mjs
node tests/browser/redesign-product.mjs
node tests/browser/signup.mjs
node tests/browser/account-recovery.mjs
node tests/browser/planner-native.mjs
node tests/browser/redesign-exam-entrances.mjs
node tests/browser/vista-guide.mjs
node tests/browser/precis-book.mjs
node tests/browser/redesign-admin.mjs
```

The disposable recovery suite needs the PHP server started with CI=true, CSSV_MAIL_TRANSPORT=php-test, and PHP sendmail_path pointing to the CLI interpreter and tests/account-native/mail-capture.php. This fixture accepts only example.invalid recipients. Registration/recovery tests capture mail locally. They do not send real email. The admin test requires a fresh synthetic owner session from the native setup; it does not bypass application authorization. These local fixtures exercise account flows without contacting a production mailbox, mentor or external evaluator.

See [coverage](coverage.md) for exact verification scope and remaining external dependencies, and [the illustrated proposal](PROPOSAL.md) for design and implemented screenshots.

## Interior navigation and responsive checks

From a running built preview, set `CSSV_TEST_BROWSER_ORIGIN=http://127.0.0.1:3018` and run the following commands with Node 22. The fixture uses loopback and synthetic learner records.

```sh
node tests/browser/redesign-interiors.mjs
node tests/browser/redesign-coverage.mjs
node tests/redesign/inventory.mjs
```

The first check opens the public archive, subject bank, books, syllabus, science studio, answer editor, account access, planner and partner pages. It exercises archive filtering, keyboard section navigation, modal search and saving a written answer. The route sweep supplies representative desktop and mobile captures for the full router inventory. The native suites above cover persisted learner data and owner permissions.

Run `node tests/browser/redesign-headings.mjs` against the local HTTPS test origin to verify desktop and mobile mastheads, keyboard language selection and the device motion preference. This check uses the same disposable native credentials and database configuration as the reader suite.

## December release checks

Run the build before the generated-file tests. Set `CSSV_BROWSER_EXECUTABLE` to Chrome or Chromium. The search test uses the same loopback origin as the redesign checks. Set `CSSV_PRACTICE_ORIGIN` to that origin for the exam practice suite.

```sh
npm run build
npm run test:all
npm run typecheck
npm run lint
npm run audit:hostinger
npm run audit:browser:seo
node tests/browser/past-paper-practice.mjs
node tests/browser/search-progressive.mjs
```

After pushing through the release branch to main, compare the full Git commit with the production `deployment-fingerprint.json`. Check the public homepage, paper practice, sign-in entry, PMS guide and health endpoint from a fresh browser.
