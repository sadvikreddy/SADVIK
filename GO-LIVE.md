# Putting the app online with Railway

## Why Railway

On your own computer, only you can open the app, and it stops when the computer is off. A hosting service is a computer on the internet that keeps the app running and gives it a web address. We chose Railway because it:

- offers a free 30-day trial without a card
- can store bookings permanently (many free hosts erase files at every restart)
- gives a secure `https` address
- needs one command to update the app

GitHub and Railway do different jobs: **GitHub keeps the code and guides safe. Railway runs the app for customers.** Bookings are stored only on Railway, never on GitHub.

The app is not tied to Railway. It can move to any host that runs Node.js 24+ and keeps files.

## Cost

**Test free first.** A new Railway account gets a 30-day trial with $5 of credit and no card. The app stops when the 30 days end or the credit is used up. Then either:

- switch to the Free plan ($0; the app sleeps when nobody uses it, so the first visit is slower), or
- upgrade to Hobby ($5 a month, always on), which is better once real customers use it.

Do one of these promptly: Railway keeps the stored bookings for only 30 days after a trial expires. Download a backup from **Control** before the trial ends.

The app needs a "volume" (permanent storage), because all bookings are kept there. Create the Railway account yourself.

## Steps

Run the commands in a terminal opened in this folder.

1. Install the Railway tool:

       npm install -g @railway/cli

2. Sign in. A browser page opens:

       railway login

   Choose **GitHub** on that page and use the account that holds this project, or use email. Accept the terms if you agree, approve the request, and return to the terminal. Check with `railway whoami`: it should show your account. If no browser opens, use `railway login --browserless` and follow the link it prints.

3. Create the project and its service:

       railway init --name lakshmi-weddings
       railway add --service lakshmi-weddings
       railway service link lakshmi-weddings

4. Run it from Singapore, the closest place to Hyderabad. Do this before adding storage, and keep only one place: an app with storage cannot run in two.

       railway scale southeast-asia=1 ams=0

   `ams` (Amsterdam) was the starting place for this account. If yours is different, set that one to 0 instead.

5. Add permanent storage (in PowerShell; Git Bash changes `/data` into a Windows path):

       railway volume add --mount-path /data

   Without it the app refuses to start, because bookings could be lost.

6. Send the app, then get its web address:

       railway up
       railway domain

   In Railway, under the service's Settings, set the health check path to `/healthz` and the restart policy to Always. (Railway no longer reads `railway.json`, so these are set there.)

7. Find the owner setup code in the log:

       railway logs

8. Open `https://<your address>/owner` straight away, enter the code and choose a strong password. The password is separate from the one used on this computer.

The online app starts fresh: bookings and stock changes made on this computer are not copied.

## Before sharing the link with customers

- [ ] Karnakar has corrected every price and count in **Stock**
- [ ] **Control**: services he does not provide are off
- [ ] **Settings**: phone, UPI ID, payment and cancellation terms are right
- [ ] A Telugu speaker has read the Telugu pages
- [ ] A test booking has gone from request to payment on a phone, then been cancelled
- [ ] **Control > Prices are final** is on
- [ ] In Railway: volume backups are on, and a spending limit is set

## Later updates

After changing the app's files, run `railway up` again. Bookings stay. The app is offline for a short moment while it restarts.

Keep exactly one copy (replica) running.

## Own web address

Buy a domain, then add it in Railway under the service's Settings > Networking.
