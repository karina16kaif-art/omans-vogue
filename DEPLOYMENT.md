# Oman’s Parfum production release

Use the existing Supabase project, Render API, and Netlify storefront. Supabase permissions
remain a production risk until the first migration commits. The revised frontend and backend
must come from the same reviewed release. The existing `d61306f` draft predates the merchant
dashboard and performance revision.

## Completed compatibility checks

The encrypted production archive was restored. Both original migrations passed against the
restored database. The final merchant migration passed twice on a disposable copy of that
restored database. Those checks preserved the 16 products and their original fields, the
settings row, and existing order data. The tested changes preserve bigint IDs, retain images
and prices, reconcile stock and delivery fee aliases, and add publication and merchandising
fields with safe defaults. Frontend build and local admin and checkout tests are complete.

## 1. Prepare both release artifacts with the current site live

1. Keep Render Auto-Deploy off and the current Netlify deployment published and locked.
   Record the current deploy references. Push only the approved revision to GitHub `main`
   and confirm its SHA. Wait for separate approval before uploading the Netlify draft.
2. Prepare a manual Netlify draft on the existing `omansvogue` site using the matching
   prebuilt `dist` and the current Render API origin. Use the CLI in draft mode with
   `--no-build`; Netlify Drop is a production upload. Check the draft’s homepage, assets
   and direct `/admin` route, and verify the live deploy ID is still locked.
   [Netlify draft deploys](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/#draft-deploys)
3. Confirm the next Render deploy has `CHECKOUT_ENABLED=false` saved. Keep separate approval
   gates for production SQL, Render deployment, Netlify publication, and opening checkout.

## 2. Pause application writes and apply the release migrations

1. In the approved cutover window, use **Manual Deploy → Deploy a specific commit** on
   the existing Render service to deploy `2aeb8306ea63aee878e44c8e365e391403b866d1` from
   `codex/omans-cutover-pause`. The pause build keeps catalogue reads available and
   blocks application writes even if the checkout flag is ignored by the old release.
   Pause any separate writers and keep the Netlify deploy published. Confirm
   `/api/health` reports `cutoverPaused: true`, the catalogue loads, and an empty
   `POST /api/orders` returns `503` with code `omans_cutover_paused`.
   [Render specific commit](https://render.com/docs/deploys#deploying-a-specific-commit)
2. Keep the existing verified archive available. If production writes since its capture
   cannot be ruled out, use the existing [backup script](scripts/backup-supabase.sh) for one
   fresh encrypted archive after the write pause. Keep both archives. No repeat restore
   rehearsal is needed. Retain the Render disk settings and Cloudinary assets.
3. With explicit approval, open the existing production Supabase project and privately
   compare it with Render’s configured `SUPABASE_URL`. In **SQL Editor**, paste each
   complete file in its own query and wait for success before running the next one.

   1. [202611180001_manual_momo_checkout.sql](supabase/migrations/202611180001_manual_momo_checkout.sql)
   2. [202611180002_catalogue_and_inventory.sql](supabase/migrations/202611180002_catalogue_and_inventory.sql)
   3. [202611190001_merchant_catalogue.sql](supabase/migrations/202611190001_merchant_catalogue.sql)
   4. [202611190002_momo_payment_instructions.sql](supabase/migrations/202611190002_momo_payment_instructions.sql)

   Each file owns its transaction and stops on a lock wait longer than five seconds.
   A successful run with no rows is expected. Stop on any error. A previous committed
   migration stays in place.
4. Run the single [read-only release check](supabase/checks/manual_momo_post_migration.sql).
   Expect RLS on all four tables, direct public table privileges denied, and backend
   read/insert/update allowed with delete/truncate denied. Check both deduplication
   indexes, the publication guard, settings revision, the payment instructions column,
   and zero inventory or fee mismatches.
   Compare product and order counts and product IDs with the cutover snapshot.

## 3. Deploy the matched release and verify while checkout is closed

1. After approval, manually deploy the exact GitHub SHA to the existing Render service
   with root `backend`, build `npm ci`, start `npm start`, health check `/api/health`,
   and `CHECKOUT_ENABLED=false`. The pause build stays live until Render promotes a
   healthy release.
2. Check the deployed `/api/health` and `/api/storefront/catalogue`. Use one valid-item
   request to `POST /api/checkout/quote` and require `503` with checkout paused. Require
   `401` on a signed-out order or admin-settings request. Verify the public catalogue
   response omits MoMo settings. These checks use no payment or order submission.
3. After separate approval, publish only the verified matching Netlify draft to the
   existing site. Keep the new published deploy locked. Verify the storefront and
   catalogue on mobile, then sign in at `/admin` and verify the settings and product
   list. Keep the existing Render origin as the frontend API target.
4. The merchant enters actual stock, MoMo number, account name and any custom checkout
   directions, and confirms the
   separate WhatsApp order number, pickup location and campus delivery charge. Keep
   checkout closed until the hosted checks and merchant configuration pass and the
   merchant explicitly approves opening checkout. Then watch one approved genuine
   pickup order. Confirm its total, one saved pending order, WhatsApp retry to the same
   receipt, and revenue only after the merchant verifies the actual payment.

## Production variables already reviewed

| Service | Variables |
| --- | --- |
| Render | `NODE_ENV=production`, `CHECKOUT_ENABLED=false`, existing `CLIENT_ORIGIN`, `CORS_ORIGINS`, `ADMIN_USERNAME`, `JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Initial admin | Existing `ADMIN_PASSWORD` must be unique and 12–128 characters. Remove the bootstrap value after verifying regular sign-in and obtain approval before changing Render settings. |
| Render disk | Keep the current mount and any configured `DATA_DIR`, `UPLOADS_DIR`, or `BRAND_UPLOADS_DIR`. |
| Netlify | `VITE_API_URL` for the existing Render origin, built into the static release. |

## Recovery stops

- **SQL error.** Keep the pause build live. Each failed SQL file rolls itself back. Retain any
  committed security migration and the encrypted snapshots while correcting the issue.
- **Render failure.** Keep the pause build live and checkout closed. The old live commit
  is a pre-cutover reference. After database changes, use a backend artifact verified
  against the migrated database and current draft-product visibility, or correct the
  issue forward.
- **Netlify failure.** The current locked deployment remains the reference until publication.
  After a publish issue, restore and lock the recorded static deploy with separate approval.
  This leaves database records intact.
- **Checkout or payment failure.** Close checkout, preserve saved orders and work forward.
  A database restore is a last resort requiring separate approval. Back up current data
  and reconcile all changes after the chosen recovery point before restoring.

[Render rollback](https://render.com/docs/rollbacks) · [Netlify rollback](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/) · [Supabase backup and restore](https://supabase.com/docs/guides/platform/backups)

## Outside-campus delivery follow-up

1. After approval, apply the single additive
   [delivery quote migration](supabase/migrations/202611190003_outside_campus_delivery.sql)
   to the existing Supabase project. It adds private quotes and an optional link from a
   completed order. Existing products, settings and orders need no data updates.
2. Deploy the matched backend to the existing Render service, then publish the matched
   frontend on the existing Netlify site. The secure links use the existing
   `CLIENT_ORIGIN` and `JWT_SECRET`. The existing checkout flag continues to apply.
3. Verify free pickup and a GH₵10 listed campus destination, then use a controlled
   outside-campus request with approval. In **Orders → Outside-campus delivery quotes**,
   confirm the rider fee and open WhatsApp to send the link. The link expires after
   24 hours. Check the product subtotal and delivery fee separately, confirm that the
   request did not create an order or reserve stock, and verify a controlled order only
   after the merchant confirms receipt of the actual MoMo payment.

Keep the additive migration in place if an application rollback is needed. The previous
release can still serve regular checkout. Restore the delivery-enabled release before
using previously issued outside-campus links.

## Merchant order workflow release

1. After approval, take and verify a fresh encrypted production backup. Record the
   live Render and Netlify release references and counts for products, settings, saved
   orders and delivery requests. Use an application-level checkout pause and ask the
   merchant to hold Orders updates during the switchover. Catalogue browsing can stay up.
2. Apply only [202611190004_merchant_order_workflow.sql](supabase/migrations/202611190004_merchant_order_workflow.sql)
   after confirming `202611190003` is present. The migration adds order references and
   workflow fields to the existing records. It preserves existing IDs, payment evidence
   and status data. History starts from rollout. Run the
   [read-only verification](supabase/checks/merchant_order_workflow_post_migration.sql)
   and compare the four counts with the paused snapshot. Require zero mismatches and
   incomplete rows, two enabled workflow triggers, RLS on, and public access denied.
3. After separate approvals, deploy the matching Render backend with checkout paused,
   then publish its matching Netlify build. Verify signed-out orders and status updates
   return `401`. Sign in and compare existing order numbers, requests and verified revenue.
   Verify catalogue availability and confirm the merchant can see status controls and
   past orders before reopening checkout with approval.
4. With approval for a controlled purchase, check pickup or fixed GH₵10 campus delivery.
   For outside campus, check one saved request, merchant fee approval, and the same order
   number after payment submission. Eugenia verifies the actual MoMo receipt and moves
   the order through fulfilment. Verify one inventory deduction and one verified sale.

If an application release fails, keep checkout paused and leave the additive schema and
saved records in place. Restore the last compatible application pair with approval and
pause merchant status writes until the matching Orders dashboard is restored.

## Same-origin storefront branding release

The last verified rollback targets are Render `dep-dc45mtrl550s738929gg` at
`b0fbf19` and locked Netlify deploy `6b085c7c401b75df49623961`. Confirm the live
references again just before the approved rollout.

### Backup gate

The November 26 backup was restored into a socket-only local PostgreSQL cluster on
the encrypted disk. All five application tables matched the live read-only row counts
and fingerprints, including all 21 product rows. The reviewed migration passed on a
disposable clone of that restore. Compare against production again before the approved
migration if new storefront records have been written in the meantime.

To refresh the archive, run this in macOS Terminal with the encrypted disk mounted:

```sh
/bin/bash "/Users/gopalgyening/Documents/OmansParfum/scripts/backup-supabase.sh" \
  "/Users/gopalgyening/Downloads/prod-ca-2021.crt" "/Volumes/Omans Backup"
```

In Supabase use the existing production project's **Connect → Session pooler → View
parameters**. Enter **Host** and **User** in the script's separate prompts. Enter the
database password only in the hidden Terminal prompt. Record the resulting archive path.

Restore the archive using [restore-supabase-staging.sh](scripts/restore-supabase-staging.sh)
into a socket-only local cluster on the encrypted disk. Verify the five table counts
against the archive. Run the [read-only fingerprint query](supabase/checks/storefront_backup_fingerprints.sql)
on production and the isolated restore using UTC sessions. Compare counts and
fingerprints without exporting customer rows. A concurrent write can cause a mismatch.
Resolve mismatches before migration review. The database backup includes the stored
Cloudinary image references. The image files themselves stay in Cloudinary.

1. After approval, record the current Render and Netlify rollback deployments and verify
   the latest database backup. Run the
   [read-only prerequisites](supabase/checks/public_storefront_brand_preflight.sql) and
   require every boolean result to be true before applying only
   [202611260001_public_storefront_brand.sql](supabase/migrations/202611260001_public_storefront_brand.sql).
   It creates a read-only public projection of the merchant's existing settings row.
   Confirm the Supabase publishable key can read the view and still has no direct access
   to `brand_settings`, `orders`, `admin_credentials`, `products`, or `delivery_quotes`.
2. Configure `BRAND_SUPABASE_URL` and `BRAND_SUPABASE_PUBLISHABLE_KEY` for the Netlify
   **Functions** scope on the existing `omansvogue` project, under **Project configuration →
   Environment variables**. Set both for Production and for the draft context that will
   exercise the function. Copy the HTTPS project API URL and the `sb_publishable_` key
   from the same Supabase project. Keep the variables unprefixed by `VITE_`. The function
   accepts only the publishable key format.
   [Netlify function configuration](https://docs.netlify.com/build/functions/configuration/)
3. Deploy the matching Render backend first. Check health, the existing brand fallback,
   and the catalogue response with `view=products`. Verify the fixed pickup location and
   GH₵10 campus rate in its `fulfilment` object. Keep the existing checkout flag.
4. Build and draft-deploy the frontend **with the Netlify Function** from the repository
   root. Run `netlify deploy --site omansvogue` against the existing site with the verified
   `VITE_API_URL`. Leave production locked during draft verification. Confirm the draft's
   `/.netlify/functions/storefront-brand` returns only public fields and revalidates with
   an ETag. A static files-only drag-and-drop upload omits the function.
   [Netlify manual deploys](https://docs.netlify.com/deploy/create-deploys/)
5. After approval, publish and lock the matching draft. Verify the existing production
   domain serves the expected build, the storefront requests the saved hero without the
   Render brand endpoint on a successful load, and a read-only checkout preview works.
   Verify refresh against the current saved settings. An unchanged request carrying
   `If-None-Match` should return `304`. Use existing saved settings for production smoke tests.
   Compare live mobile and desktop Lighthouse results with the recorded baseline.

If the same-origin function is unavailable, the storefront uses the existing Render
branding endpoint. If rollback is needed, restore the previous Netlify deployment first.
The additive view can remain in place and the earlier frontend still works with the
updated Render backend.

The admin navigation and date-filtered Analytics report require no database migration.
Deploy their matching backend before the frontend. Verify signed-out analytics requests
return `401`, then sign in and check the four admin sections, a date filter, and one
read-only checkout quote. The report uses order creation dates for counts and Ghana
payment verification dates for revenue. Legacy receipts without a collection use the
current primary collection or the order item's recorded category.

## Separate domain connection for omansparfum.com

1. Wait for the owner to confirm registrar ownership and approve domain changes. Record
   existing DNS records and Netlify's current production deployment and hostname.
2. Prepare the existing Render backend to allow `https://omansparfum.com` and
   `https://www.omansparfum.com` alongside the existing Netlify origin in `CORS_ORIGINS`.
   Keep the existing checkout link origin until the domain works over HTTPS.
3. On the existing Netlify project add `omansparfum.com`. At the current DNS provider
   add the apex record Netlify displays and the `www` CNAME. Preserve existing mail
   and verification records. [Netlify external DNS instructions](https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/)
4. Verify the apex and `www` redirect policy, Netlify-managed certificate, homepage,
   branding endpoint, admin sign-in and a read-only checkout quote. Keep the existing
   Netlify hostname available as a fallback. [Netlify HTTPS instructions](https://docs.netlify.com/manage/domains/secure-domains-with-https/https-ssl/)
5. After the new origin passes, update `CLIENT_ORIGIN` for newly generated checkout
   links, the canonical and Open Graph URLs, `robots.txt`, and the sitemap. Verify
   existing delivery links still resolve, and retest both origins before treating the
   domain as the primary customer address.
