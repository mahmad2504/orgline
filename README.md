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
3. Upload the approved email list as a CSV or TXT file.
4. Invite the root person with an email from that list and copy the invite link.
5. The root person opens the invite, creates a username and password, and adds their team.
6. Every person on the chart needs a unique approved email. Each added person gets an invite link. After they create a username and password, that invite link stops working. Later sign-in uses username and password.
7. If someone forgets a password, admin can generate a password reset link from the Admin page.

This version does not send email. Invite and password-reset links are shown in the app so they can be copied and shared.

SQLite data is stored in `data/orgchart.db`. Uploaded pictures are stored in `data/uploads`.
