<!-- GitHub Setup Instructions for YOLOv8 Object Detection Project -->

# 📤 How to Push Your Object Detection Project to GitHub

Follow these step-by-step instructions to upload your project to your GitHub profile.

---

## Step 1: Install Git

### Download Git for Windows
1. Visit: https://git-scm.com/download/win
2. Download the 64-bit installer
3. Run the installer and follow the default settings
4. Restart your computer or PowerShell after installation

**Verify Installation:**
```powershell
git --version
```
You should see: `git version 2.x.x.windows.1`

---

## Step 2: Create a New Repository on GitHub

1. Go to: https://github.com/24ad080-ai (your GitHub profile)
2. Click the **"+"** icon (top-right) → **"New repository"**
3. Fill in these details:
   - **Repository name:** `objectdetection`
   - **Description:** "YOLOv8 Object Detection Web Application with Flask"
   - **Public/Private:** Choose **Public** (if you want it visible)
   - **Initialize with:** Leave all unchecked
4. Click **"Create repository"**

You'll see a page with commands. Don't use those yet—follow our instructions below instead.

---

## Step 3: Configure Git (First Time Only)

Open PowerShell and run:

```powershell
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

Example:
```powershell
git config --global user.name "24ad080"
git config --global user.email "your.email@gmail.com"
```

---

## Step 4: Initialize Git in Your Project

Navigate to your project folder and initialize Git:

```powershell
cd c:\Users\kspra\Desktop\objectdetection
git init
git add .
git commit -m "Initial commit: YOLOv8 Object Detection Web App"
```

Expected output:
```
[master (root-commit) abc1234] Initial commit: YOLOv8 Object Detection Web App
 X files changed, Y insertions(+)
```

---

## Step 5: Connect to GitHub and Push

Replace `YOUR_USERNAME` with your actual GitHub username (`24ad080`):

```powershell
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/objectdetection.git
git push -u origin main
```

Example with your username:
```powershell
git branch -M main
git remote add origin https://github.com/24ad080-ai/objectdetection.git
git push -u origin main
```

---

## Step 6: Authentication

When you run `git push`, you'll be prompted:

**Option A: Personal Access Token (Recommended)**
1. Go to: https://github.com/settings/tokens/new
2. Create a "Classic" token with `repo` scope
3. Copy the token
4. When prompted, paste the token as your password

**Option B: GitHub CLI**
1. Install GitHub CLI: https://cli.github.com
2. Run: `gh auth login`
3. Select HTTPS and authenticate

**Option C: SSH (Advanced)**
Follow: https://docs.github.com/en/authentication/connecting-to-github-with-ssh

---

## Step 7: Verify Your Project on GitHub

1. Go to: https://github.com/24ad080-ai/objectdetection
2. You should see all your files displayed
3. Click on `app.py`, `README.md`, etc. to verify the content

---

## 📝 Making Updates to Your Repository

After you've pushed the initial commit, to add changes:

```powershell
cd c:\Users\kspra\Desktop\objectdetection
git add .
git commit -m "Your change description"
git push
```

Example:
```powershell
git add .
git commit -m "Fix bug in webcam detection"
git push
```

---

## ⚠️ Common Issues & Solutions

### Issue: "fatal: pathspec 'origin' does not match any files"
**Solution:** Make sure you're in the project directory:
```powershell
cd c:\Users\kspra\Desktop\objectdetection
```

### Issue: "rejected – the tip of your current branch is behind its remote counterpart"
**Solution:** Pull first, then push:
```powershell
git pull --rebase
git push
```

### Issue: "Permission denied (publickey)" or Authentication fails
**Solution:** Use HTTPS instead of SSH, or generate a Personal Access Token (see Step 6)

### Issue: Large file warning when pushing
**Solution:** The project is excluded to `.gitignore` for large files like `*.pt` models. To force push them:
```powershell
git add yolov8n.pt --force
git commit -m "Add YOLOv8 model"
git push
```

---

## 🔗 Useful Links

- **Your GitHub Profile:** https://github.com/24ad080-ai
- **Create New Repository:** https://github.com/new
- **Git Documentation:** https://git-scm.com/doc
- **GitHub Help:** https://docs.github.com
- **Create Token:** https://github.com/settings/tokens/new

---

## Summary

After following these steps, your project will be available at:
```
https://github.com/24ad080-ai/objectdetection
```

Congratulations! Your YOLOv8 Object Detection Web App is now on GitHub! 🎉
