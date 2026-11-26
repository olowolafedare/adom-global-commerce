# Adom Global Commerce - Complete Setup Guide

## Overview
This guide walks you through setting up Neon PostgreSQL database, configuring Google OAuth, and deploying to Vercel with all necessary environment variables.

---

## 1. Setting Up Neon Database

### Step 1: Create a Neon Project
1. Go to [Neon Console](https://console.neon.tech)
2. Sign up or log in to your account
3. Click **"Create Project"**
4. Configure your project:
   - **Project Name**: `adom-global-commerce` (or your preferred name)
   - **Region**: Choose the region closest to your users (e.g., US East, Europe West)
   - **Postgres Version**: 16 (default)
   - Click **"Create Project"**

### Step 2: Get Your Database Connection String
1. Once created, you'll see your project dashboard
2. Click on **"Connection Details"** or the connection string section
3. **IMPORTANT**: Select **"Pooled connection"** (not Direct connection)
   - The pooled connection URL ends with `-pooler.neon.tech`
4. Copy the connection string - it looks like:
   ```
   postgresql://username:password@ep-xxx-xxx.us-east-2.aws.neon.tech:5432/neondb?sslmode=require
   ```
5. Save this for the next steps

### Step 3: Configure Database Schema
The app automatically creates tables when it starts, but you can verify by:
1. Go to **SQL Editor** in Neon Console
2. Run this query to check if tables exist:
   ```sql
   SELECT table_name FROM information_schema.tables 
   WHERE table_schema = 'public';
   ```
3. Expected tables: `users`, `sessions`, `products`, `orders`

---

## 2. Setting Up Google OAuth

### Step 1: Create Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Click **"Select a Project"** → **"New Project"**
3. Project Details:
   - **Project Name**: `Adom Global Commerce`
   - Click **"Create"**

### Step 2: Enable Google+ API
1. In your new project, go to **APIs & Services** → **Library**
2. Search for **"Google+ API"** or **"Google Identity"**
3. Click **"Enable"**

### Step 3: Create OAuth Consent Screen
1. Go to **APIs & Services** → **OAuth consent screen**
2. Choose **External** (or Internal if using Google Workspace)
3. Fill in required information:
   - **App name**: `Adom Global Commerce`
   - **User support email**: Your email
   - **Developer contact**: Your email
4. Click **"Save and Continue"**
5. **Scopes**: Skip this for now (default scopes are fine)
6. Click **"Save and Continue"**
7. **Test users** (if External): Add your email for testing
8. Click **"Save and Continue"**

### Step 4: Create OAuth 2.0 Credentials
1. Go to **APIs & Services** → **Credentials**
2. Click **"+ Create Credentials"** → **"OAuth client ID"**
3. Configure:
   - **Application type**: Web application
   - **Name**: `Adom Web Client`
   - **Authorized JavaScript origins**:
     - For development: `http://localhost:5173`
     - For production: `https://your-vercel-domain.vercel.app`
   - **Authorized redirect URIs**: 
     - **Leave this EMPTY** (the app uses popup token flow, not redirect)
4. Click **"Create"**
5. **IMPORTANT**: Copy the **Client ID** (looks like `xxxxx.apps.googleusercontent.com`)
   - You don't need the Client Secret for this implementation
6. Save the Client ID for the next steps

### Step 5: Add Vercel Domain to Authorized Origins (After Deployment)
1. After deploying to Vercel, go back to Google Cloud Console
2. Navigate to **Credentials** → Edit your OAuth client
3. Add your Vercel URL to **Authorized JavaScript origins**:
   - `https://your-app-name.vercel.app`
4. Click **"Save"**

---

## 3. Environment Variables Configuration

### Local Development (.env file)
Create a `.env` file in your project root with these values:

```env
# Neon Database - Use POOLED connection string from Neon dashboard
DATABASE_URL=postgresql://username:password@ep-xxx-xxx.us-east-2.aws.neon.tech:5432/neondb?sslmode=require

# Google OAuth - Client ID from Google Cloud Console
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com

# Optional: Expose to frontend (or let it fetch from /api/config)
VITE_GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com

# Session Security - Generate a random string (32+ characters)
# You can use: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
SESSION_SECRET=your-random-secret-here-change-this-in-production

# API Configuration
ADOM_API_PORT=8787
HOST=127.0.0.1

# Convex (if you're using it)
VITE_CONVEX_URL=https://your-convex-deployment.convex.cloud
CONVEX_SITE_URL=http://localhost:5173
CONVEX_DEPLOYMENT=your-deployment-name
```

### Generate SESSION_SECRET
Run this command in your terminal to generate a secure random secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 4. Vercel Deployment Configuration

### Step 1: Prepare for Deployment
1. Make sure your code is committed to Git
2. Push to GitHub, GitLab, or Bitbucket

### Step 2: Deploy to Vercel
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click **"Add New..."** → **"Project"**
3. Import your Git repository
4. Configure project:
   - **Framework Preset**: Vite
   - **Root Directory**: `./` (default)
   - **Build Command**: `npm run build` (default)
   - **Output Directory**: `dist` (default)

### Step 3: Add Environment Variables in Vercel
In the **Environment Variables** section, add these one by one:

**Required Variables:**

| Variable Name | Value | Description |
|--------------|-------|-------------|
| `DATABASE_URL` | `postgresql://user:pass@ep-xxx.neon.tech/db?sslmode=require` | Your Neon pooled connection string |
| `GOOGLE_CLIENT_ID` | `xxxxx.apps.googleusercontent.com` | Your Google OAuth Client ID |
| `SESSION_SECRET` | Generate using the command below | 32+ character random hex string |

**Optional Variables:**

| Variable Name | Value | Description |
|--------------|-------|-------------|
| `VITE_GOOGLE_CLIENT_ID` | Same as GOOGLE_CLIENT_ID | Exposes to frontend (optional, app fetches from /api/config) |

**Important Notes:**
- Keep `SESSION_SECRET` private and never commit it to Git
- Database URL **must** use the pooled connection (hostname ending with `-pooler.neon.tech`)
- All variables should be added to **Production**, **Preview**, and **Development** environments
- The app runs as serverless functions on Vercel, so `ADOM_API_PORT` and `HOST` are not needed

### Step 4: Deploy
1. Click **"Deploy"**
2. Wait for the build to complete
3. Your app will be live at `https://your-app-name.vercel.app`

### Step 5: Update Google OAuth with Vercel URL
1. Go back to [Google Cloud Console](https://console.cloud.google.com)
2. Navigate to **APIs & Services** → **Credentials**
3. Edit your OAuth 2.0 Client ID
4. Add your Vercel URL to **Authorized JavaScript origins**:
   ```
   https://your-app-name.vercel.app
   ```
5. Click **"Save"**

---

## 5. Verification Steps

### Test Database Connection
1. After deployment, visit: `https://your-app-name.vercel.app/api/health`
2. You should see:
   ```json
   {
     "ok": true,
     "database": true,
     "google": true
   }
   ```

### Test Authentication
1. Visit your deployed site
2. Click on the sign-in button
3. Try both:
   - **Email/Password registration** (creates account in Neon)
   - **Google Sign-In** (should open popup and authenticate)

### Check Database Records
1. Go to Neon Console → SQL Editor
2. Run queries to verify data:
   ```sql
   -- Check users
   SELECT id, email, name, provider, created_at FROM users;
   
   -- Check products (should be seeded automatically)
   SELECT COUNT(*) FROM products;
   
   -- Check sessions
   SELECT user_id, created_at, expires_at FROM sessions;
   ```

---

## 6. Troubleshooting

### "Database not configured" Error
- **Cause**: `DATABASE_URL` environment variable is missing or invalid
- **Fix**: Verify the connection string in Vercel dashboard and ensure it's the **pooled connection**

### Google Sign-In Not Working
- **Cause**: Authorized JavaScript origins not configured
- **Fix**: Add your domain (both localhost and Vercel) to Google OAuth settings

### "Session token expired" on every refresh
- **Cause**: `SESSION_SECRET` is not set or keeps changing
- **Fix**: Set a permanent `SESSION_SECRET` in Vercel environment variables

### Database Schema Not Created
- **Cause**: App hasn't started or database connection failed
- **Fix**: Check Vercel logs, ensure DATABASE_URL is correct

### CORS Errors
- **Cause**: API calls from different origin
- **Fix**: Add `CORS_ORIGIN` environment variable with your frontend URL

---

## 7. Optional: Convex Setup (if needed)

If you're using Convex for real-time features:

1. Go to [Convex Dashboard](https://dashboard.convex.dev)
2. Create a new project
3. Run `npx convex dev` locally to get deployment URL
4. Add Convex environment variables to Vercel:
   - `VITE_CONVEX_URL`
   - `CONVEX_DEPLOYMENT`
   - `CONVEX_SITE_URL`

---

## 8. Security Checklist

- [ ] Generated a secure random `SESSION_SECRET`
- [ ] Using Neon **pooled connection** (ends with `-pooler`)
- [ ] Google OAuth origins include both localhost and production domain
- [ ] Environment variables are set in Vercel (not in .env committed to Git)
- [ ] `.env` file is in `.gitignore`
- [ ] Database credentials are not exposed in client-side code
- [ ] SSL is enabled for database connections (`?sslmode=require`)

---

## Summary of What You Need

### From Neon:
✅ **Database Connection String** (pooled - ends with `-pooler.neon.tech`)
   - Example: `postgresql://user:pass@ep-xxx-pooler.neon.tech/neondb?sslmode=require`

### From Google Cloud:
✅ **OAuth 2.0 Client ID** (looks like `xxxxx.apps.googleusercontent.com`)

### Generated Locally:
✅ **SESSION_SECRET** - Run this command to generate:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

### In Vercel Environment Variables:
- `DATABASE_URL` → Your Neon pooled connection string
- `GOOGLE_CLIENT_ID` → Your Google OAuth Client ID  
- `SESSION_SECRET` → Generated random hex string
- `VITE_GOOGLE_CLIENT_ID` → (Optional) Same as GOOGLE_CLIENT_ID

### After Deployment:
✅ Update Google OAuth settings with your Vercel URL
✅ Test `/api/health` endpoint

---

## Support & Resources

- **Neon Documentation**: https://neon.tech/docs
- **Google OAuth Setup**: https://developers.google.com/identity/protocols/oauth2
- **Vercel Deployment**: https://vercel.com/docs
- **This App's Auth Flow**: Uses Google Identity Services (popup token flow)

---

**Last Updated**: January 2025
