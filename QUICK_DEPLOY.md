# 🚀 Quick Deploy to Vercel (5 Minutes)

## Step 1: Push to GitHub

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Ready to deploy"

# Create a new repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git branch -M main
git push -u origin main
```

## Step 2: Deploy on Vercel

1. Go to **[vercel.com](https://vercel.com)** and sign up/login (use GitHub)
2. Click **"Add New Project"**
3. Import your GitHub repository
4. Vercel auto-detects Next.js - just click **"Deploy"**
5. Wait ~2 minutes
6. **Done!** Your app is live at `https://your-project.vercel.app`

## Step 3: Add Environment Variables (Optional)

If you're using AssemblyAI for voice:

1. Go to your project on Vercel
2. Click **Settings** → **Environment Variables**
3. Add: `NEXT_PUBLIC_ASSEMBLYAI_API_KEY` = `your_api_key_here`
4. Click **"Redeploy"**

## ✅ That's it!

Your app is now live and will auto-deploy on every git push!

**Your live link:** `https://your-project.vercel.app`

---

### Need help?
- Check `DEPLOYMENT.md` for detailed instructions
- Vercel docs: https://vercel.com/docs
