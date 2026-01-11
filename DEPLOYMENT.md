# Deployment Guide - FutureLab AI Concierge

This guide will help you deploy your Next.js app to get a working public link.

## 🚀 Quick Deploy Options

### Option 1: Vercel (Recommended - Easiest)

Vercel is made by the creators of Next.js and offers the easiest deployment.

#### Steps:

1. **Push your code to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```

2. **Deploy on Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Sign up/login with GitHub
   - Click "Add New Project"
   - Import your GitHub repository
   - Vercel will auto-detect Next.js settings
   - Add environment variable: `NEXT_PUBLIC_ASSEMBLYAI_API_KEY` (if using AssemblyAI)
   - Click "Deploy"
   - Your app will be live in ~2 minutes!

3. **Your live link will be**: `https://your-project-name.vercel.app`

#### Environment Variables on Vercel:
- Go to Project Settings → Environment Variables
- Add: `NEXT_PUBLIC_ASSEMBLYAI_API_KEY` = your API key

---

### Option 2: Netlify

1. **Push code to GitHub** (same as above)

2. **Deploy on Netlify**
   - Go to [netlify.com](https://netlify.com)
   - Sign up/login with GitHub
   - Click "Add new site" → "Import an existing project"
   - Select your GitHub repository
   - Build settings:
     - Build command: `npm run build`
     - Publish directory: `.next`
   - Add environment variable: `NEXT_PUBLIC_ASSEMBLYAI_API_KEY`
   - Click "Deploy site"

3. **Your live link will be**: `https://your-project-name.netlify.app`

---

### Option 3: Railway

1. **Push code to GitHub**

2. **Deploy on Railway**
   - Go to [railway.app](https://railway.app)
   - Sign up/login with GitHub
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your repository
   - Railway auto-detects Next.js
   - Add environment variable in Variables tab
   - Your app will be live!

3. **Your live link will be**: `https://your-project-name.up.railway.app`

---

### Option 4: Render

1. **Push code to GitHub**

2. **Deploy on Render**
   - Go to [render.com](https://render.com)
   - Sign up/login with GitHub
   - Click "New" → "Web Service"
   - Connect your GitHub repository
   - Settings:
     - Build Command: `npm install && npm run build`
     - Start Command: `npm start`
   - Add environment variable: `NEXT_PUBLIC_ASSEMBLYAI_API_KEY`
   - Click "Create Web Service"

3. **Your live link will be**: `https://your-project-name.onrender.com`

---

## 📋 Pre-Deployment Checklist

Before deploying, make sure:

- [ ] Code is pushed to GitHub
- [ ] `.env.local` is NOT committed (should be in `.gitignore`)
- [ ] Environment variables are set in the deployment platform
- [ ] `data/` folder exists (for leads storage)
- [ ] API routes are working locally

---

## 🔧 Build & Test Locally First

Test your production build locally:

```bash
npm run build
npm start
```

Visit `http://localhost:3000` to test the production build.

---

## 🌐 Custom Domain (Optional)

All platforms above allow you to add a custom domain:

- **Vercel**: Project Settings → Domains
- **Netlify**: Site Settings → Domain Management
- **Railway**: Settings → Domains
- **Render**: Settings → Custom Domains

---

## 🔐 Environment Variables

Make sure to add these in your deployment platform:

- `NEXT_PUBLIC_ASSEMBLYAI_API_KEY` (if using AssemblyAI for voice)

---

## 📝 Notes

- **Vercel** is recommended for Next.js apps (fastest, easiest)
- All platforms offer free tiers
- Your app will auto-deploy on every git push
- Environment variables are secure and not exposed to the client (except `NEXT_PUBLIC_*`)

---

## 🆘 Troubleshooting

### Build fails?
- Check build logs in your platform
- Make sure all dependencies are in `package.json`
- Test build locally first: `npm run build`

### Environment variables not working?
- Make sure variable names match exactly
- Redeploy after adding variables
- Check if variables are set for "Production" environment

### API routes not working?
- Make sure you're using the correct API routes
- Check server logs in your deployment platform
- Verify environment variables are set

---

## 🎉 After Deployment

Once deployed, you'll have:
- ✅ A public URL (e.g., `https://your-app.vercel.app`)
- ✅ Auto-deployments on every git push
- ✅ HTTPS enabled automatically
- ✅ Global CDN for fast loading

Share your link: `https://your-app.vercel.app` 🚀
