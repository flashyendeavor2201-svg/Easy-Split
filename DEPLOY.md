# Deploying SplitEasy (MongoDB Atlas + Render + Vercel)

Order matters: **Atlas → GitHub → Render → Vercel → back to Render** (to allow the Vercel URL).

## 1. MongoDB Atlas (database)
1. Sign up at https://www.mongodb.com/cloud/atlas → create a **free (M0)** cluster.
2. **Database Access** → Add New Database User → username + password (use letters/numbers only, avoids URL-encoding trouble). Role: *Read and write to any database*.
3. **Network Access** → Add IP Address → **Allow access from anywhere** (`0.0.0.0/0`). Render's free tier has no fixed IP.
4. **Database** → Connect → Drivers → copy the connection string:
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
   Replace `<password>` with your real password. Keep it secret.

## 2. GitHub
Create an empty repo (e.g. `spliteasy`), then in the `split-easy` folder:
```bash
git init
git add .
git commit -m "SplitEasy"
git branch -M main
git remote add origin https://github.com/<you>/spliteasy.git
git push -u origin main
```
`.gitignore` already keeps `node_modules`, `.env` and your local data out of the repo.

## 3. Render (backend API)
1. https://render.com → New → **Web Service** → connect the GitHub repo.
2. Settings:
   - Runtime: **Node**
   - Build Command: `npm install --include=dev && npm run build:server`
   - Start Command: `npm start`
   - Instance type: **Free**
   - Health Check Path: `/api/health`
3. Environment variables:
   - `MONGODB_URI` = your Atlas string from step 1
   - `NODE_VERSION` = `22`
   - `FRONTEND_URL` = leave for now (set in step 5)
4. Deploy. When it's live, open `https://<your-service>.onrender.com/api/health` — you should see
   `{"status":"ok","storage":"mongodb"}`. If it says `"file"`, `MONGODB_URI` isn't set.

(There is also a `render.yaml` Blueprint if you prefer New → Blueprint.)

## 4. Vercel (frontend)
1. https://vercel.com → Add New → Project → import the same repo.
2. Framework Preset: **Other**. Leave the root directory as is — `vercel.json` already sets the build command (`npm run build:client`) and output (`dist/client`).
3. Environment variable: `VITE_API_URL` = `https://<your-service>.onrender.com` (no trailing slash).
4. Deploy, then open the Vercel URL.

## 5. Allow the frontend on the backend (CORS)
In Render → Environment, set `FRONTEND_URL` = `https://<your-app>.vercel.app` (no trailing slash; comma-separate if you have several) and let it redeploy.

## Notes
- **Free Render sleeps after ~15 min idle**; the first request can take ~30–60 s. Open the site once before showing it to anyone.
- If you change `VITE_API_URL`, redeploy the Vercel project (it's baked in at build time).
- Local development is unchanged: `npm install && npm run dev` (uses `data/store.json` unless you export `MONGODB_URI`).
- Test against Atlas locally: `MONGODB_URI="..." npm run dev`.

## Links to submit
- Frontend (Vercel): `https://<your-app>.vercel.app`
- Backend (Render): `https://<your-service>.onrender.com/api/health` (and `/api/state`)
- Source: your GitHub repo
