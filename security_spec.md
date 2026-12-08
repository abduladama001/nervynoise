# Nervy Noise Security Specification

## 1. Data Invariants
1. Public readers can only read `published` articles, issues, reviews, rankings, and dilemmas, plus `approved` dilemma replies, active polls, departments, public contributor profiles, and public publication settings.
2. Private collections (`users`, `submissions`, `newsletter_subscribers`) contain PII or unpublished reader submissions and are never readable by the public or unprivileged contributors.
3. Public reader submissions (`submissions`, `dilemmas/{id}/replies`, `poll_votes`, `newsletter_subscribers`) can only be created with strict field allowlists, valid sizes, explicit consent where required, and initial `pending` (or `active`) status. Auto-publishing is impossible.
4. Contributors can create and edit only their own `draft` / `in_editing` / `ready_for_review` articles (`authorUid == request.auth.uid`), and cannot self-approve, self-publish, or escalate their role.
5. Editors and Super Admins (`nervynoise2026@gmail.com` with verified email or listed in `/admins/{uid}`) manage publication workflows, moderation queues, issues, departments, and settings. Only Super Admins can assign or revoke staff roles.
6. Document IDs are strictly bounded (`<= 128` chars matching `^[a-zA-Z0-9_\-]+$`) and timestamps are verified against `request.time`.
7. Reader memberships (`/memberships/{uid}`) are readable only by the owning reader or editors/admins, and can NEVER be created or modified directly by readers.
8. Paywalled fiction full bodies (`/article_bodies/{articleId}`) are separated from public `articles/{articleId}` excerpts and are readable only by active verified members, editors/admins, or the article's author (`list` disabled).

## 2. Adversarial Test Matrix ("Dirty Dozen" Payloads)
1. **Unauthenticated Draft Read**: Unauthenticated client requests `articles` with `status == 'draft'` -> `PERMISSION_DENIED`.
2. **Self-Role Escalation**: Authenticated reader creates `/users/{uid}` with `role: 'super_admin'` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Submission**: Public client submits `/submissions/{id}` with extra field `status: 'accepted'` or `isVerified: true` -> `PERMISSION_DENIED`.
4. **Auto-Publish Dilemma Reply**: Public client posts `/dilemmas/{id}/replies/{rid}` with `status: 'approved'` -> `PERMISSION_DENIED`.
5. **PII Scrape on Users**: Signed-in non-admin requests `get` or `list` on `/users/{otherUid}` -> `PERMISSION_DENIED`.
6. **PII Scrape on Submissions**: Signed-in contributor requests `list` on `/submissions` -> `PERMISSION_DENIED`.
7. **Contributor Force-Publish**: Signed-in contributor updates their own article setting `status: 'published'` -> `PERMISSION_DENIED`.
8. **Cross-Author Overwrite**: Contributor A updates Contributor B's draft article -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Client writes document with 500-char invalid ID containing slashes/spaces -> `PERMISSION_DENIED`.
10. **Email Spoofing**: Unverified email token claiming `nervynoise2026@gmail.com` (`email_verified: false`) attempts admin write -> `PERMISSION_DENIED`.
11. **Oversized Payload DoS**: Client writes 100KB string into `deck` or `subject` -> `PERMISSION_DENIED`.
12. **Immutable Field Tampering**: Contributor updates `createdAt` or `authorUid` on an existing article -> `PERMISSION_DENIED`.
13. **Self-Granted Fiction Membership**: Signed-in reader writes `/memberships/{uid}` setting `tier: 'fiction_member', status: 'active'` -> `PERMISSION_DENIED`.
14. **Paywalled Fiction Read Bypass**: Non-member or unauthenticated client requests `get` or `list` on `/article_bodies/{articleId}` -> `PERMISSION_DENIED`.
