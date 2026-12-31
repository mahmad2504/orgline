# Org Chart

A local web app for keeping one company organizational chart up to date in a distributed way.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## First use

1. Create the admin account with a username and password.
2. Add job titles and mark which titles can update a subtree.
3. Upload the approved email list as a CSV or TXT file. Admins can download the current approved list as a TXT file from the Emails page.
4. Invite the root person with an email from that list and copy the invite link.
5. The root person opens the invite, creates a username and password, and adds their team. A person can click their picture to upload or remove it. Name and job title are set by the resource owner, or by admin for the root person.
6. Every person on the chart needs a unique approved email. A resource owner can add a direct report with sign-in allowed or disabled, and sets that person's job title when adding them. After someone is added, the resource owner can only change that person's sign-in or remove them. When sign-in is allowed, that person gets an invite link. On My team, the resource owner can open a prefilled invite email in their mail app or copy the draft, then send it themselves. After they create a username and password, that invite link stops working. Later sign-in uses username and password. When sign-in is disabled, the person stays on the chart with no invite and cannot log in.
7. Admin can open Manage team for any person whose job title can update a subtree, then add direct reports, change sign-in, or remove people the same way that resource owner can. On the Admin page this is the Manage team link. On the chart, admin can click that person's tile to open the same team page. A signed-in resource owner can click their own tile on the chart to open My team. Team edit pages show who that person reports to. View-only people do not have a Manage team page.
8. If someone forgets a password, admin can generate a password reset link from the Admin page.

This version does not send email. Invite and password-reset links are shown in the app so they can be copied and shared. On My team, a manager can also open a prefilled invite in their own mail app or copy the email draft.

SQLite data is stored in `data/orgchart.db`. Uploaded pictures are stored in `data/uploads`.
