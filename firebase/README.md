# Firebase

Security rules for the Firebase project **hunters-shield** (database in Mumbai, asia-south1).

| File | What it is |
|---|---|
| `firestore.rules` | Who can read and write each part of the database (locked until each collection gets a tested rule) |
| `storage.rules` | Who can read and write uploaded files (locked for now) |
| `firestore.indexes.json` | Database indexes |

Hosting settings and the project ID are in `firebase.json` and `.firebaserc` at the project root, where the
Firebase CLI expects them. Deploy the website with `npm run deploy:web` from the project root.
