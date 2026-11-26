# Deployment Checklist - Quick Reference

Use this checklist to quickly deploy your Adom Global Commerce app to Vercel with Neon database and Google OAuth.

---

## ✅ Pre-Deployment Checklist

### 1. Neon Database Setup
- [ ] Created Neon account at https://console.neon.tech
- [ ] Created new project
- [ ] Copied **pooled connection string** (ends with `-pooler.neon.tech`)
- [ ] Connection string includes `?sslmode=require`

**Your Connection String Should Look Like:**
```
postgresql://username:password@ep-xxx-pooler.us-east-2.aws.neon.tech:5432/neondb?sslmode=require
```

---

### 2. Google OAuth Setup
- [ ] Created Google Cloud project at https://console.cloud.google.com
- [ ] Enabled Google+ API or Google Identity
- [ ] Created OAuth consent screen
- [ ] Created OAuth 2.0 Client ID (Web application type)
- [ ] Added `http://localhost:5173` to Authorized JavaScript origins (for local dev)
- [ ] Left Authorized redirect URIs empty (app uses popup flow)
- [ ] Copied Client ID (looks like `xxxxx.apps.googleusercontent.com`)

---

### 3. Generate SESSION_SECRET
Run this command in your terminal:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
- [ ] Generated and saved SESSION_SECRET
- [ ] Keep it private (never commit to Git)

---

## 🚀 Vercel Deployment Steps

### 1. Push to Git
```bash
git add -A
git commit -m "Ready for deployment"
git push origin main
```

### 2. Import to Vercel
- [ ] Go to https://vercel.com/dashboard
- [ ] Click "Add New..." → "Project"
- [ ] Import your repository
- [ ] Framework preset: **Vite** (auto-detected)
- [ ] Root Directory: `./`
- [ ] Build Command: `npm run build`
- [ ] Output Directory: `dist`

### 3. Add Environment Variables
In Vercel project settings, add these variables for **Production, Preview, and Development**:

**Required:**
```env
DATABASE_URL=postgresql://user:pass@ep-xxx-pooler.neon.tech/db?sslmode=require
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
SESSION_SECRET=your-generated-hex-string-here
```

**Optional:**
```env
VITE_GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
```

- [ ] Added `DATABASE_URL`
- [ ] Added `GOOGLE_CLIENT_ID`
- [ ] Added `SESSION_SECRET`
- [ ] (Optional) Added `VITE_GOOGLE_CLIENT_ID`

### 4. Deploy
- [ ] Click "Deploy"
- [ ] Wait for build to complete
- [ ] Note your Vercel URL: `https://your-app-name.vercel.app`

---

## 🔧 Post-Deployment Configuration

### 1. Update Google OAuth
- [ ] Go to Google Cloud Console → Credentials
- [ ] Edit your OAuth 2.0 Client ID
- [ ] Add Vercel URL to Authorized JavaScript origins:
  ```
  https://your-app-name.vercel.app
  ```
- [ ] Save changes

### 2. Test Your Deployment

#### Check Health Endpoint
Visit: `https://your-app-name.vercel.app/api/health`

Expected response:
```json
{
  "ok": true,
  "database": true,
  "google": true
}
```

- [ ] Health check returns `ok: true`
- [ ] `database: true` (Neon connected)
- [ ] `google: true` (Google OAuth configured)

#### Test Authentication
- [ ] Visit your deployed site
- [ ] Click sign-in button
- [ ] Try email/password registration
- [ ] Try Google sign-in
- [ ] Verify user is logged in
- [ ] Check cart functionality
- [ ] Place a test order

---

## 🗄️ Verify Database

Go to Neon Console → SQL Editor and run:

```sql
-- Check if tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public';

-- Should see: users, sessions, products, orders

-- Check products seeded
SELECT COUNT(*) FROM products;

-- Check users (after creating test account)
SELECT id, email, name, provider, created_at FROM users;
```

- [ ] Tables created automatically
- [ ] Products seeded
- [ ] Test user exists

---

## 🐛 Troubleshooting Quick Fixes

### "Database not configured" error
**Fix:** Check DATABASE_URL in Vercel environment variables. Must use **pooled connection** (with `-pooler` in hostname).

### Google Sign-In fails
**Fix:** Verify your Vercel URL is added to Google OAuth Authorized JavaScript origins.

### "Session expired" on every page refresh
**Fix:** Ensure SESSION_SECRET is set in Vercel and doesn't change between deployments.

### CORS errors
**Fix:** Add `CORS_ORIGIN` environment variable with your frontend URL if API is on different domain.

### Database tables not created
**Fix:** Check Vercel function logs. Database schema is created automatically on first API request.

---

## 📋 Environment Variables Summary

### Local Development (.env file)
```env
DATABASE_URL=postgresql://...
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
VITE_GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
SESSION_SECRET=your-hex-string
ADOM_API_PORT=8787
HOST=127.0.0.1
```

### Vercel Production
```env
DATABASE_URL=postgresql://...
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
SESSION_SECRET=your-hex-string
VITE_GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com (optional)
```

---

## 🔐 Security Checklist

- [ ] `.env` is in `.gitignore`
- [ ] Never committed secrets to Git
- [ ] SESSION_SECRET is 32+ characters
- [ ] Using Neon pooled connection
- [ ] Google OAuth origins configured for production domain
- [ ] Database uses SSL (`?sslmode=require`)

---

## 📚 Important Links

- **Neon Console:** https://console.neon.tech
- **Google Cloud Console:** https://console.cloud.google.com
- **Vercel Dashboard:** https://vercel.com/dashboard
- **Full Setup Guide:** See `SETUP_GUIDE.md` in this repository

---

## ✨ You're Done!

Your Adom Global Commerce app should now be:
- ✅ Deployed on Vercel
- ✅ Connected to Neon PostgreSQL
- ✅ Google OAuth working
- ✅ Authentication functional
- ✅ Ready for users

**Next Steps:**
- Customize products in `shared/catalog.json`
- Add more features
- Monitor Vercel function logs
- Scale with Neon's auto-scaling database

---

**Last Updated:** January 2025
