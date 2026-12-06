# Improvin’ Your Day

Production entrypoint: index.html. Preserve Supabase server verification, RLS, user data and existing report calendar rules. The generated review-app.html is an isolated sample; never add its sample identity behavior to the real entrypoint.

For every user-visible release, give SITE_RELEASE a unique ID and add a dated Turkish/English entry to SITE_CHANGES in index.html. This sends “Site güncellenmiştir!” once per release. Keep release details in the notification inbox, without a separate Updates navigation page. Describe implemented changes only.

Run npm test and python scripts/build-preview.py after edits. Check responsive layouts and changed interactions in the supported preview. Keep VALIDATION.md accurate about checks and verification limits. Preserve the ongoing task's publication authorization.

Use index.html and the current tests/entrypoint.test.cjs contract suite, not retired prototype HTML. npm run build:preview generates the isolated test site; npm run test:e2e runs the supported Playwright harness after the pinned driver and browsers are installed. Keep legacy prototype URL redirects in vercel.json. The pre-cleanup source snapshot is retained on backup/pre-cleanup-20261206. Do not rewrite Git history or remove active assets solely because a filename looks obsolete.
