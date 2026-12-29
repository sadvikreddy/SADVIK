# Lakshmi Weddings & Events

A complete booking app for a wedding and tent-house business in Hyderabad. Customers plan an event and send a booking request from their phone. The owner sets the final price, records payments and controls the stock.

![Node.js 24+](https://img.shields.io/badge/Node.js-24%2B-339933?logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=black)
![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite&logoColor=white)
![No dependencies](https://img.shields.io/badge/npm_packages-0-0B5048)

![Customer home page](docs/screenshots/home.png)

## On the phone

| Customer: home | Customer: choose items | Owner: bookings |
|:---:|:---:|:---:|
| <img src="docs/screenshots/phone-home.png" width="250" alt="Customer home page on a phone"> | <img src="docs/screenshots/phone-items.png" width="250" alt="Item cards with photos and prices"> | <img src="docs/screenshots/phone-owner.png" width="250" alt="Owner bookings page on a phone"> |

## What it does

**For customers**
- Plan by occasion, date and number of guests, from 193 items and services
- See what is free on the chosen dates
- Send a request, then follow or cancel the booking with its number and mobile number
- Use it in English or Telugu, and install it on the phone like an app

**For the owner**
- Set the final price, record payments and refunds
- Mark every item as in stock, on request or hidden, with count, price and photo
- Pause bookings, switch off services and block closed days
- See a calendar, download bookings for Excel and download backups

**Behind the screens**
- The same stock cannot be booked twice for the same dates
- Every owner action is checked on the server, not only hidden on the screen
- Automatic daily backups, and automated tests for the booking rules

<details>
<summary><b>More screenshots: owner dashboard</b></summary>

![Owner bookings](docs/screenshots/owner-bookings.png)
![Owner stock and prices](docs/screenshots/owner-stock.png)

</details>

Names and prices in the screenshots are samples.

**Guides:** [Using the app](GUIDE.md) · [Putting it online](GO-LIVE.md)

## Start it

Double-click `Start app.bat`, or run `npm start`. Needs Node.js 24 or newer; there is nothing else to install.

- Customers: http://localhost:3000
- Owner: http://localhost:3000/owner (the first visit asks for the setup code shown in the black window)

## Files

| Where | What |
|---|---|
| `lib/seed.js` | Starting catalogue, packages, business details and terms (first run only) |
| `lib/store.js` | Database and all booking, price, stock and refund rules |
| `server.js` | Web server, sign-in and photo uploads |
| `public/` | Customer app, owner dashboard, English and Telugu words (`words.js`) |
| `public/samples/` | Sample item photos. `credits.json` lists each photographer and licence; keep it with the photos |
| `docs/screenshots/` | Pictures used on this page |
| `test/` | Tests: `npm test` |
| `data/` | Live bookings, photos and owner password. **Back this folder up.** Never share it. |

After the first start, everything is changed in the owner dashboard, not in the files.

## Who controls what

Only the owner password opens the dashboard. Customers can only send a request, look up their own booking (booking number plus mobile number) and cancel it. The server checks this on every action, so a switched-off service cannot be booked even by someone bypassing the screen.

| Dashboard page | Controls |
|---|---|
| Bookings, Calendar | Final prices, payments, status, cancellations, refunds |
| Stock | Every item: we have it, on request or hidden; count, price, photo |
| Control | Pause bookings, switch off services or occasions, packages, closed days, top message, business details, photos, backup, activity list |
| Settings | Phone, UPI ID, payment and cancellation terms, password |

## Backups

The app keeps a daily copy of the last 14 days in `data/backups`. These are on the same disk, so also press **Control > Download backup** every week and keep the file somewhere private. Event photos are not in it.

To restore: stop the app, delete `bookings.db-wal` and `bookings.db-shm` in the data folder, replace `bookings.db` with the backup file (renamed to `bookings.db`), and start again.

## Forgot the owner password

Start the app once with the environment variable `OWNER_RESET=1`. A new setup code appears in the server window or hosting log. Remove the variable afterwards, or the password is cleared at every start. Bookings are not touched.

## Going online

See [GO-LIVE.md](GO-LIVE.md).

## Photo credits

The sample photos come from Wikimedia Commons and Flickr under Creative Commons or public domain terms. Each photographer, licence and source link is in [credits.json](public/samples/credits.json) and is shown in the app when a photo is opened. Photos were resized; no other changes were made.
