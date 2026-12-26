# Firebase Setup Guide — Recovera

Recovera supports **Firebase Authentication** (Email/Password) and **Cloud Firestore** to securely store:
- User profiles (`users/{uid}`)
- Assessment results & checklist answers (`users/{uid}`)
- Saved personal recovery checklists (`users/{uid}/savedChecklists/{id}`)

Until you add your Firebase project keys, Recovera automatically uses the built-in Node.js REST API (`server.js`) and local offline backup.

## 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Under **Build → Authentication → Sign-in method**, enable **Email/Password**.
3. Under **Build → Firestore Database**, create a database in **Production mode**.

## 2. Add Your Web App Config
1. Go to **Project Settings → General → Your apps → Web (`</>`)**.
2. Copy the `firebaseConfig` object and paste its values into [js/firebase-config.js](js/firebase-config.js).

## 3. Deploy Firestore Security Rules
Copy the contents of [firestore.rules](firestore.rules) into **Firestore Database → Rules** and click **Publish**.

These rules enforce strict per-user isolation: only an authenticated user whose `request.auth.uid` matches `{userId}` can read or modify their profile, assessment results, or saved checklists.

## 4. Run Recovera
```powershell
node server.js
```
Open `http://localhost:3000`. Once configured, the dashboard database pill will automatically switch to **Firebase Firestore**.
