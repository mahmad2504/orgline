# Org Chart

A local web app for keeping one company organizational chart up to date in a distributed way.

## Run on a server

The server only needs Git and Docker. Node.js and npm are not required on the host. Docker installs them inside the image while building.

```bash
git clone https://github.com/mahmad2504/orgline.git
cd orgline
docker compose up --build -d
```

To update later:

```bash
git pull
docker compose up --build -d
```

Open `http://SERVER_ADDRESS:4000`.

Git does not include the live chart. SQLite data and uploaded pictures stay in `data/` on the server, so they persist across updates and container restarts. Copy `data/` onto the server only if this machine should keep an existing chart.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:4000](http://localhost:4000).

## First use

1. Create the admin account with a username and password.
2. Add job titles and mark which titles can update a subtree. On the Job titles page, search or filter the titles you have already added.
3. Add approved emails one at a time from the Emails page, or upload the company email list as a CSV or TXT file. Admins can download the current approved list as a TXT file from the Emails page, and can remove unused emails from that list. An email that is already on the chart can be force removed; that person is also removed from the chart, along with their subtree. Force removing the root person's email clears the chart.
4. Invite the root person with an email from that list and copy the invite link.
5. The root person opens the invite, creates a password, and adds their team. Their username is their email. A person can click their picture to upload or remove it. Name is set by the resource owner, or by admin for the root person. Admin can later change the root person's job title on the Admin page. The root person must keep a title that can update a subtree.
6. Every person on the chart needs a unique approved email. A resource owner can add a direct report with sign-in allowed or disabled, and sets that person's job title when adding them. After someone is added, the resource owner can change that person's job title or sign-in on the same row, or remove them. If a direct report's title can update a subtree, the resource owner can open Manage team for that person and add or edit that sub-lead's reports, including further nested teams. When sign-in is allowed, that person gets an invite link. On My team, the resource owner can copy the invite email draft and invite link, then send them themselves. After they create a password, that invite link stops working. Later sign-in uses their email and password. When sign-in is disabled, the person stays on the chart with no invite and cannot log in.
7. Each signed-in person sees their own org chart: themselves at the top, plus everyone below them. They cannot see their manager, anyone above them, or people in other branches. Admin still sees the full company chart. Admin can open Manage team for any person whose job title can update a subtree, then add direct reports, change job title or sign-in, or remove people the same way that resource owner can. On the Admin page this is the Manage team link. On the chart, admin can click that person's tile to open the same team page. A signed-in resource owner can click their own tile on the chart to open My team, or click another resource owner in their subtree to manage that person's team. View-only people do not have a Manage team page. If a person's title is changed to a view-only title, they keep their reports but lose My team and Manage team access.
8. If someone forgets a password, admin can generate a password reset link from the Admin page.

This version does not send email. Invite and password-reset links are shown in the app so they can be copied and shared. On My team, a manager can also copy the invite email draft and invite link.

SQLite data is stored in `data/orgchart.db`. Uploaded pictures are stored in `data/uploads`.
