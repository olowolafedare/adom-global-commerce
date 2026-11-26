# Quick Start - Deploy WITHOUT Google OAuth

Your app now works perfectly without Google OAuth! You can deploy immediately with just email/password authentication, and add Google sign-in later when ready.

---

## 🚀 Deploy to Vercel NOW (5 Minutes)

### What You Need:

**Only 2 things to deploy:**

1. **DATABASE_URL** - Your Neon PostgreSQL connection string
2. **SESSION_SECRET** - A random security key

Google OAuth is now **optional** - the button won't show if not configured.

---

## Step 1: Create Neon Database (3 minutes)

1. Go to https://console.neon.tech
2. Sign up/Login
3. Click **"Create Project"**
4. Copy the **Pooled connection** string (ends with `-pooler.neon.tech`)

**Example:**
```
postgresql://user:pass@ep-cool-bird-12345-pooler.us-east-2.aws.neon.tech:5432/neondb?sslmode=require
```

✅ Save this for Vercel

---

## Step 2: Generate SESSION_SECRET (30 seconds)

Run this in your terminal:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Example output:**
```
4f8a2c9e1d3b7a6f5e4d3c2b1a9f8e7d6c5b4a3f2e1d9c8b7a6f5e4d3c2b1a0
```

✅ Copy this string

---

## Step 3: Deploy to Vercel (2 minutes)

1. Go to https://vercel.com/dashboard
2. Click **"Add New..."** → **"Project"**
3. Import your GitHub repository
4. Add **Environment Variables**:

### Add These 2 Variables:

| Variable Name | Value | Environments |
|--------------|-------|--------------|
| `DATABASE_URL` | Your Neon connection string | ✅ All |
| `SESSION_SECRET` | Your generated hex string | ✅ All |

5. Click **"Deploy"**

---

## ✅ You're Live!

Your app will deploy with:
- ✅ Email/Password sign up and login
- ✅ Neon PostgreSQL database
- ✅ Secure session management
- ✅ Shopping cart functionality
- ✅ Order placement

**Google Sign-In button is hidden** (will appear when you add Google OAuth later)

---

## 🧪 Test Your Deployment

### 1. Check Health
Visit: `https://your-app.vercel.app/api/health`

Expected:
```json
{
  "ok": true,
  "database": true,
  "google": false
}
```

✅ `google: false` is fine - means Google OAuth not configured yet

### 2. Create Account
1. Visit your app
2. Click "Sign In"
3. Click "Create account" tab
4. Fill in:
   - Name
   - Email
   - Password (8+ characters)
5. Click "Create my account"

✅ You should be logged in!

### 3. Test Shopping
1. Browse products
2. Add items to cart
3. Place an order

---

## 🎨 What Works Without Google OAuth

✅ **Everything except Google sign-in:**
- Email/password registration
- Email/password login
- User sessions
- Shopping cart
- Order placement
- Product browsing
- Database operations

The only thing missing is the "Continue with Google" button (which is hidden).

---

## 📱 Add Google OAuth Later (Optional)

When you're ready, follow these steps:

### 1. Set Up Google OAuth (10 minutes)
- Go to https://console.cloud.google.com
- Create project
- Enable Google+ API
- Create OAuth Client ID
- Get your Client ID

### 2. Add to Vercel
In Vercel project settings, add one more environment variable:

| Variable Name | Value |
|--------------|-------|
| `GOOGLE_CLIENT_ID` | `xxxxx.apps.googleusercontent.com` |

### 3. Update Google Settings
Add your Vercel URL to Google OAuth **Authorized JavaScript origins**

### 4. Done!
The "Continue with Google" button will automatically appear. No code changes needed!

---

## 🔐 Current Security Features

Even without Google OAuth, your app has:

✅ **Secure Password Storage**
- Passwords hashed with scrypt
- Never stored in plain text

✅ **Session Security**
- Http-only cookies (can't be accessed by JavaScript)
- Tokens hashed with SESSION_SECRET
- 30-day expiration

✅ **Database Security**
- SSL connection to Neon (`?sslmode=require`)
- Pooled connections for serverless
- Input validation on all endpoints

✅ **Rate Limiting**
- Auth endpoints limited to prevent brute force
- 40 attempts per 10 minutes

---

## 🐛 Troubleshooting

### "Database not configured"
**Fix:** Check DATABASE_URL in Vercel. Must be pooled connection (with `-pooler`)

### Session expires on refresh
**Fix:** Make sure SESSION_SECRET is set in Vercel and doesn't change

### Can't create account
**Check:**
- Database is connected (`/api/health` shows `database: true`)
- Password is 8+ characters
- Email format is valid

### Blank page / White screen
**Fix:** This was caused by missing Google Client ID - now fixed! Google OAuth is optional.

---

## 📊 Database Tables

Your database automatically creates these tables:

| Table | Purpose |
|-------|---------|
| `users` | User accounts (email, password hash, name, avatar) |
| `sessions` | Active user sessions (token hashes, expiration) |
| `products` | Product catalog (auto-seeded from `shared/catalog.json`) |
| `orders` | Customer orders (items, delivery address, status) |

You can view them in Neon Console → SQL Editor

---

## 🎯 Minimal Vercel Environment Variables

**Required (2):**
```env
DATABASE_URL=postgresql://user:pass@ep-xxx-pooler.neon.tech/db?sslmode=require
SESSION_SECRET=4f8a2c9e1d3b7a6f5e4d3c2b1a9f8e7d6c5b4a3f2e1d9c8b7a6f5e4d3c2b1a0
```

**Optional (add later):**
```env
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
```

That's it! No other variables needed.

---

## ✨ Summary

Your app is production-ready with just **2 environment variables**:

1. ✅ **DATABASE_URL** - Connects to Neon PostgreSQL
2. ✅ **SESSION_SECRET** - Secures user sessions

Google OAuth is optional and can be added anytime without code changes.

**Deploy now, add Google later!** 🚀

---

**Need Help?**
- Full setup guide: `SETUP_GUIDE.md`
- Deployment checklist: `DEPLOYMENT_CHECKLIST.md`

**Last Updated:** January 2025
