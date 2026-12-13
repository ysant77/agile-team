# Privacy policy

Last updated: 13 December 2026. This page applies to the Forge app "agile-team" (panel name
"Agile team verifier") for Jira. The app is a hackathon project. It is given as it is, with no
commercial service behind it.

## What the app stores

The app stores its data in the Forge storage of your own Atlassian site. Data of one site is
never shared with a different site.

- **An audit record of actions.** Each record holds the Atlassian account id of the person who
  acted (the person who made a claim, recorded acceptance criteria, linked a pull request, gave an
  approval or a sign-off, or created a work item), the time, and the work item key.
- **Work data.** Acceptance criteria and their checks, verdicts and their reasons, links to pull
  requests, approvals and sign-offs, and the progress of a claim. From the release after 2.5.0 (2.6.0,
  built from 1b46672), the app also keeps each verdict as one record for each claim, with the account id of the
  claimant. This is the same verdict that the issue property holds. It is kept so that two claims
  on one work item cannot remove the verdict of the other claim. In the same way, each saved model
  review (advice, not counted) is kept as one record; it holds no account id. A claim that was not
  checked is kept as one record with its reason; it holds no account id. The app also keeps short
  locks for some values while it writes them: a time and a random token, with no personal data.
  A lock is deleted after the write.
- **Investigation data, when a user asks the app to look into a symptom.** The symptom text that
  the user typed, the hypothesis, the cited file lines, and the account id of that user.
- **Drafts of work items** that wait for the user's confirmation, for at most 30 minutes.
- **Issue properties** on the work item: the stored acceptance criteria, the verdicts and the
  sign-off.

The app's storage keeps account ids. It does not store email addresses or passwords. Version 2.6.0
(production from 8 to 13 Dec 2026) also kept display names in one place: the progress record of a
claim (the key `claim-progress:<claim id>`) keeps the text of the verdict comment, and in 2.6.0 that
text holds the display names described in the next section. The progress record stays after the
claim is done, until the app is uninstalled from the site. From 2.7.0 (production from 13 Dec 2026)
the app keeps the comment text with account ids there and puts the names in only when it posts the
comment. The records that 2.6.0 wrote are not changed; those keep the comment text with the names
until the app is uninstalled. The stored
verdicts and the audit records keep account ids, not names.
An Atlassian account id is personal data, so this app stores personal data.

## What the app writes to Jira comments

The app posts one verdict comment for each claim on the work item. On the runs of record, each
claim got one verdict comment. A retry at the wrong moment can post a second comment for the same
claim; `docs/CLAIM-LEASE-LIMITS.md` lists these cases. From the release after 2.5.0 (2.6.0, built from 1b46672), this comment names a person by the display name that Jira gives for the account id, in these five
places only: who recorded the acceptance criteria, who linked the pull request, who signed off,
who adopted a check, and who made a human decision. The comment does not hold the account id.
When Jira does not give the name in time, or gives an error, the comment uses a role word
("the claimant" or "another person"). The app makes the name one line of plain text before it
writes it: it removes line breaks, control and direction characters, square brackets and
backslashes, and it keeps at most 80 characters. Version 2.5.0 and earlier put the account id in
these places of the comment.

A Jira comment is Jira content. It is visible to the people who can browse the work item, and it
stays when the app is uninstalled, until a person deletes it. The stored verdict and the audit record keep
the account id. In 2.6.0 the progress record of the claim also keeps the text of the comment, with
the display names (see "What the app stores"); from 2.7.0 it keeps account ids there. The panel shows
a person from the account id with the Atlassian user component.

## How long

The stored data has no expiry date today. It is removed when the app is uninstalled from the site.
The verdict comments are Jira comments: uninstalling the app does not remove them.

## What leaves your site

- The app reads from the GitHub API (`api.github.com`) for one repository: pull requests,
  commits, check runs and CI reports. These are read requests only. The app's owner sets that
  repository and a read-only token for each environment of the app (today the public demo cases
  repository); a site administrator cannot change them, and the site supplies no token.
- The app sends no Jira content, no account id and no symptom text to GitHub.
- The app's own code calls no AI model. The Rovo agents that come with the app use the model of
  the Atlassian platform, under Atlassian's own terms.
- The app sends data to no other service.

## Who can see what

- A verdict, its reasons and the audit record of a work item are visible to people who can browse
  that work item in Jira.
- An investigation finding is visible to the user who made it, and to people who can browse a work
  item that was created from it.

## Your choices

- A site administrator can uninstall the app at any time. This removes the stored data.
- To ask a question or to ask for removal of data, open an issue at
  https://github.com/ysant77/agile-team/issues. Do not put personal data in a public issue.

## Changes

A change of this page is made through a pull request in this repository, so its history is public.
