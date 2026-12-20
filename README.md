# Hotel Booking System — recovered source

This archive contains the backend and Vercel configuration supplied in the recovery conversation, the original dependency lockfile and design stylesheet, and the frontend and 11 original JPEG images retrieved from the live deployment. It is a recovery copy, not a redesigned or security-hardened release.

## Run locally on Windows

1. Extract the archive. Open the `hotel-booking-system` folder in File Explorer. It should contain `package.json` and `server.js`.
2. Install a supported Node.js LTS version (Node.js 22 or 24) if needed.
3. Open PowerShell inside the project folder (type `powershell` in File Explorer's address bar).
4. Create your private settings file:
   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```
   Fill in your Supabase URL, backend-only Supabase key, sending Gmail address, Gmail app password and a strong JWT secret. Use a new JWT secret for a separate deployment if the original is unavailable. Users must sign in again on the new deployment. Never share the values. Save and close Notepad.
5. Install dependencies and start the server:
   ```powershell
   npm.cmd ci
   npm.cmd start
   ```
6. Open http://localhost:3000 in your browser.

The existing Supabase database is external to this archive. The original database schema/data and real environment variables are not included. This ZIP has no private credentials. Do not upload the real `.env` or `node_modules` to GitHub.

## Before a public AWS deployment

Keep the Vercel deployment running until the migration has been tested. Use a private GitHub repository for now. The recovered application needs a security and functionality review before public hosting:

- The original room create/update/delete endpoints lack server-side admin authentication and authorization.
- The original booking endpoint trusts the client-supplied price and does not validate availability or overlapping reservations.
- Several pages insert database/user-controlled content into HTML without escaping it.
- Review Supabase Row Level Security and table grants, and keep the privileged backend key strictly server-side.
- The original registration insert does not request returned rows, although the next line expects a returned user; verify and correct registration.
- The original legacy stylesheet references `public/css/images/hotel.jpg`, which was not among the recovered images.
- Verify dependencies, authentication, room data, images, bookings, email delivery, and HTTPS before exposing an AWS instance.

No changes were made to the live website or database during recovery. The original application logic and design have been preserved; the new files are this README, `.gitignore`, and `.env.example`.
