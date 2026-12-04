# 🚀 Deployment Guide

Your AR Maze Runner project is ready to push to GitHub and deploy!

## ✅ What's Already Done

- ✓ Git repository initialized
- ✓ All files committed (48 files)
- ✓ .gitignore configured
- ✓ README.md created
- ✓ Deployment configs added (Vercel, Netlify, GitHub Pages)

---

## 📤 Step 1: Push to GitHub

### Option A: Using GitHub CLI (Recommended)

```bash
# Install GitHub CLI if not installed
winget install --id GitHub.cli

# Authenticate
gh auth login

# Create repo and push
gh repo create ar-maze-runner --public --source=. --remote=origin --push
```

### Option B: Manual Setup

1. **Go to GitHub.com** and create a new repository named `ar-maze-runner`
2. **Don't initialize** with README (we already have one)
3. **Copy the repository URL** (looks like: `https://github.com/YOUR_USERNAME/ar-maze-runner.git`)
4. **Run these commands:**

```bash
cd "c:\Users\ADMIN\.gemini\antigravity\scratch\ar-maze-runner"
git remote add origin https://github.com/YOUR_USERNAME/ar-maze-runner.git
git branch -M main
git push -u origin main
```

**If prompted for credentials:**
- Username: Your GitHub username
- Password: Use a **Personal Access Token** (not your password)
  - Generate at: https://github.com/settings/tokens
  - Scopes needed: `repo`, `workflow`

---

## 🌐 Step 2: Deploy (Choose One)

### Option 1: Vercel (Best for this project)

1. Go to **https://vercel.com**
2. Sign in with GitHub
3. Click **"Add New Project"**
4. Import `ar-maze-runner` repository
5. Click **Deploy** (Vercel auto-detects Vite config)
6. Done! You'll get a URL like: `https://ar-maze-runner.vercel.app`

**Pros:**
- ✅ Free HTTPS (required for camera)
- ✅ Auto-deploy on git push
- ✅ Fast global CDN
- ✅ Perfect for WebXR apps

---

### Option 2: Netlify

1. Go to **https://netlify.com**
2. Sign in with GitHub
3. Click **"Add new site" → Import from Git**
4. Select `ar-maze-runner`
5. Build settings are already in `netlify.toml`
6. Click **Deploy**
7. Done! You'll get: `https://ar-maze-runner.netlify.app`

---

### Option 3: GitHub Pages (Free)

1. Push to GitHub (Step 1)
2. Go to your repo **Settings → Pages**
3. Under "Build and deployment":
   - Source: **GitHub Actions**
4. The workflow in `.github/workflows/deploy.yml` will auto-deploy
5. Done! URL: `https://YOUR_USERNAME.github.io/ar-maze-runner`

**Note:** GitHub Pages requires extra config for HTTPS camera access.

---

## 📱 After Deployment

### Test on Mobile

1. Open deployed URL on your **Android phone** (Chrome/Edge)
2. Allow camera permissions
3. Point camera at a flat surface
4. Tap to place maze and start playing!

### Wireless Camera Mode

1. **Phone:** `https://your-app.vercel.app/mobile-camera`
2. **Laptop:** `https://your-app.vercel.app/play?source=remote`

---

## 🔧 Commands Reference

```bash
# Build locally
npm run build

# Start dev server
npm run dev

# Start camera relay
npm run relay

# View git status
git status

# Push changes
git add .
git commit -m "Your message"
git push
```

---

## ⚠️ Important Notes

1. **HTTPS Required** - Camera only works on HTTPS or localhost
2. **WebXR Support** - Best on Android Chrome/Edge
3. **Permissions** - Users must allow camera access
4. **Network** - Wireless mode needs both devices on same network (dev only)

---

## 🆘 Troubleshooting

**"Camera permission denied"**
- Check browser settings → Site permissions → Camera
- Ensure HTTPS is enabled

**"WebXR not supported"**
- Use Chrome/Edge on Android
- Some iOS browsers have limited support

**Push rejected**
- Create Personal Access Token: https://github.com/settings/tokens
- Use token as password when pushing

---

## ✨ Next Steps After Deployment

- Share your deployed URL!
- Add custom domain in Vercel/Netlify
- Enable analytics
- Add more levels in `src/data/levels.ts`

**Your project is ready to deploy! Choose a platform above and follow the steps.** 🎉
