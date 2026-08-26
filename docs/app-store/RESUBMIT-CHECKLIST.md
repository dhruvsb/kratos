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
   This is also what un-greys the resubmit path.
2. **Put the seven-item answer in App Review Information → Notes.** The Messages thread belongs to
   the *closed* submission; the next reviewer reads **Notes**. The pre-rejection notes in
   [`COMPLIANCE-ANSWERS.md`](./COMPLIANCE-ANSWERS.md) §5b are **not** sufficient — they never answer
   items 2, 5, 6 or 7, which is exactly what the 2.1 rejection asked for. Paste the merged block
   below instead; it supersedes §5b.
3. **Attach the screen recording to the Attachment field on that same page** — *not* only to a
   message. App Review Information has a native **Attachment** field, and a file there travels with
   the submission. (An earlier version of this file said to host the video externally and link it.
   Unnecessary: use the built-in field.)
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
6. **Save → Update Review → Resubmit to App Review.** Three distinct buttons, in that order, and the
   first two are not the last one:
   - **Save** commits the edits to the version. It greys out once there is nothing unsaved.
   - **Update Review** (top right of the version page) pushes the saved edits onto the rejected item
     inside the submission.
   - **Resubmit to App Review** (back on the submission page, App Review → the submission) is the only
     control that returns the version to the queue. Stopping after *Update Review* leaves the
     submission at **Unresolved Issues** — still out of review.
   No new binary is needed: 2.1 *Information Needed* is answered with metadata and notes, so build
   **1.0.0 (2)** is resubmitted as-is.

## Paste this into App Review Information → Notes (3,727 chars; the field caps at 4,000)

Merged so one field carries both the sign-in instructions the reviewer needs and all seven answers.

```
Kratos is a workout logger. It is free, has no in-app purchases, and needs no
special hardware. This note answers the seven items App Review asked for.

DEMO ACCOUNT AND SIGN-IN
Sign-in is standard email + password. Use the demo email and password in the App
Review Information fields above: enter them on the sign-in screen and tap Sign
In. ("Forgot password?" emails a one-time recovery code; you do not need it.)

1. SCREEN RECORDING
Attached above. Captured on a physical iPhone 15 running iOS 26.6, starting at
app launch. It covers signing in, the calendar and history view, routines and
settings, creating a routine, starting a workout and logging weight, reps and
sets, reopening it in history, voice logging with the microphone permission
prompt, Sync from Apple Health with the Health permission prompt, the voice
logging switch, and deleting an account.

2. DEVICES AND OS VERSIONS TESTED
iPhone 15 and iPhone 16 on iOS 26.6 as physical devices, plus the iPhone 16 Pro
Max and iPhone 17 Pro simulators on iOS 26. iOS only, built with Expo SDK 57 and
React Native.

3. WHAT THE APP DOES AND WHO IT IS FOR
Kratos is for people who lift weights. Logging sets while training is slow, so
people stop doing it and lose track of what they lifted last time. Kratos solves
that two ways: a set grid with a keypad, and optional voice logging, where you
say "bench press 80 kilos for 8 reps" and it becomes a logged set. It also keeps
routines, an exercise library, workout history, per-exercise weight progress,
streaks and a calendar. For adults who lift and want a fast, private record.

4. REACHING THE MAIN FEATURES
a. Core loop: from Home tap Start (or pick a routine), add exercises, log weight,
   reps and sets with the grid and keypad, then tap Finish for the summary.
   Finished workouts appear on Home in the calendar and history list. Tap one to
   open it, and tap an exercise inside it for that lift's weight history.
b. Voice logging is optional. Tap the microphone and say a set out loud. iOS asks
   for microphone permission first. The clip goes over HTTPS to our Supabase Edge
   Function and on to OpenAI, which transcribes and parses it into a set. This is
   the only reason the app requests microphone access, audio is used for nothing
   else, and it can be turned off in Settings.
c. Apple Health is optional and read-only. It reads recent strength workout
   summaries so days you forgot to log still appear. Declining blocks nothing.
No sample files needed. Weights are in kg by default, switchable to lb.

5. EXTERNAL SERVICES
Supabase: authentication, the Postgres database and the Edge Functions. It holds
the account and all workout data, with row-level security so each user reads only
their own rows. OpenAI: speech to text and parsing of the spoken set. Audio and
the resulting text go through that Edge Function only to return the transcription
and the parse, never for advertising or tracking, and the user agrees in the app
before the first upload. No analytics, advertising, crash reporting or tracking
SDKs, no IDFA, no data sold. Both are named in the privacy policy:
https://dhruvsb.github.io/kratos/legal/privacy-policy.html

6. REGIONAL DIFFERENCES
None. Same features and content in every region, nothing region-gated, free
worldwide, nothing depends on location. The only difference a user sees is the
weight unit, kg or lb, set in Settings.

7. REGULATED INDUSTRY AND THIRD-PARTY MATERIAL
Neither applies. Kratos is a personal fitness tracker, not a medical device, and
gives no medical advice — already declared as not a regulated medical device in
App Information. No protected third-party material: the exercise library is my
own and everything else is the user's own data.
```

## If it is rejected a second time on the same guideline

Then the reviewer could not do something the notes claim, and the fix is evidence, not more prose:
re-record the exact step they name, and use **Contact Us → App Review** for a status question. An
expedited-review request is available but spend it on a real blocker, not on a queue wait.
