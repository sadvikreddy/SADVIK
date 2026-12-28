# Lakshmi Weddings & Events: booking app

Customers plan an event and send a booking request. The owner sets the final price, records payments and manages stock.

**Using the app:** [GUIDE.md](GUIDE.md). **Putting it online:** [GO-LIVE.md](GO-LIVE.md).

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
