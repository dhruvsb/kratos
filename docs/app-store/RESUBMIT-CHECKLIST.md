# Resubmit checklist — clearing "Unresolved Issues" on build 1.0.0 (2)

**Why this file exists.** Build 1.0.0 (2) was rejected **2026-08-17** under *Guideline 2.1.0
Performance: App Completeness*. The seven-item answer in
[`REVIEW-REPLY-2.1-INFORMATION-NEEDED.md`](./REVIEW-REPLY-2.1-INFORMATION-NEEDED.md) was sent as a
**Reply to App Review on 2026-08-21**, and by **2026-08-26** Apple had not responded. That is the
expected outcome, not a delay: a reply is correspondence, it does not put the version back in a queue.

## The rule

| State in App Store Connect | What it means |
|---|---|
| Submission = **Unresolved Issues**, item = **Rejected** | The version is **out of review**. No reviewer is assigned and none will be. |
| **Reply to App Review** | Correspondence only. Apple's help: you may correspond *"until you resubmit to App Review."* |
| **Resubmit to App Review** | The only control that puts the version back in the queue. Enabled once you **edit** (or remove) every rejected item — which is why it looks greyed out while nothing has changed since the rejection. |

Waiting on a reply is not a plan. Reply if you want the reviewer's eyes on the detail, then resubmit.

## Do these in order

1. **Edit the rejected item.** App Review → the submission → **Edit** on the `iOS App 1.0.0` row.
   This is also what un-greys **Resubmit to App Review**.
2. **Paste the seven-item answer into App Review Information → Notes.** The Messages thread belongs to
   the *closed* submission; the next reviewer reads **Notes**. This step was always in the plan — do it
   now if it was skipped.
3. **Give the screen recording a durable URL.** A file attached to a message does not travel with a
   resubmission. Host the recording (unlisted video link or a public URL) and put that link in Notes.
4. **Prove the demo account signs in — on a device, today.** `appreview@kratos.app` /
   `KratosReview2026!`. A demo credential that fails is the single most common way to earn the *same*
   2.1 rejection twice. **Do not rotate this password before approval** (see `CONTEXT.md` — rotation is
   deliberately deferred; it is in the public repo, and changing it mid-review breaks the reviewer).
5. **`curl` every public URL in the listing and in the build.**
   ```
   curl -o /dev/null -w '%{http_code}\n' https://dhruvsb.github.io/kratos/legal/privacy-policy.html
   curl -o /dev/null -w '%{http_code}\n' https://dhruvsb.github.io/kratos/legal/support.html
   ```
   Both must be **200**. These 404'd once already (2026-08-21) and the privacy link is compiled into
   build 1.0.0 (2), so a dead page is a 5.1.1 finding on top of the 2.1 one. *(Cannot be verified from a
   cloud agent session — `dhruvsb.github.io` is blocked by the sandbox egress proxy. Run it yourself.)*
6. **Resubmit to App Review.** No new binary is needed — 2.1 *Information Needed* is answered with
   metadata and notes, so build **1.0.0 (2)** is resubmitted as-is.

## If it is rejected a second time on the same guideline

Then the reviewer could not do something the notes claim, and the fix is evidence, not more prose:
re-record the exact step they name, and use **Contact Us → App Review** for a status question. An
expedited-review request is available but spend it on a real blocker, not on a queue wait.
