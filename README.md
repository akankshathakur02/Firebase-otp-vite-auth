# Firebase OTP Auth Assignment (React + Vite)

This project implements:
- Firebase Authentication with Phone OTP
- OTP verification flow with reCAPTCHA
- User token storage (`auth_token`) for identification
- Session restore and logout handling

## 1) Create Firebase project

1. Open [Firebase Console](https://console.firebase.google.com/)
2. Create a project
3. Go to **Build > Authentication > Sign-in method**
4. Enable **Phone**
5. In **Settings > Authorized domains**, add:
   - `localhost`
   - Your deployment domain (for example: `your-app.vercel.app`)
6. Create a Web app inside Firebase and copy config values

## 2) Configure environment

1. Copy `.env.example` to `.env`
2. Fill all `VITE_FIREBASE_*` values from Firebase app config

## 3) Run locally

```bash
npm install
npm run dev
```

Open the shown local URL.

## 4) OTP testing notes

- Use real phone numbers in production mode
- For quick testing, Firebase supports test phone numbers in Authentication settings

## 5) Deploy and get live link (Vercel fastest)

1. Push code to GitHub
2. Open [Vercel](https://vercel.com/) and import the repo
3. Add all `VITE_FIREBASE_*` env variables in Vercel project settings
4. Deploy
5. Add deployed domain to Firebase Authorized domains

Your live link will be:
- `https://<your-project-name>.vercel.app`

## 6) Token storage details

After successful verification:
- Firebase ID token is stored in `localStorage` as `auth_token`
- User basic identity is stored as `auth_user`

On logout both keys are removed.
