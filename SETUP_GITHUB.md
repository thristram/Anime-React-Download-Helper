# GitHub Repository Setup Guide

Follow these steps to create and connect your GitHub repository:

## Step 1: Create a GitHub Repository

1. Go to [GitHub](https://github.com) and sign in
2. Click the "+" icon in the top right corner
3. Select "New repository"
4. Fill in the repository details:
   - **Repository name**: `AnimeReactDownloadHelper` (or your preferred name)
   - **Description**: "A Next.js application for tracking anime progress and managing download commands"
   - **Visibility**: Choose Public or Private
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
5. Click "Create repository"

## Step 2: Connect Your Local Repository to GitHub

After creating the repository, GitHub will show you commands. Use these commands in your terminal:

```bash
cd /Users/thristram/Documents/Projects/ReactProjects/AnimeReactDownloadHelper

# Add the remote (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/AnimeReactDownloadHelper.git

# Or if you prefer SSH (requires SSH key setup):
# git remote add origin git@github.com:YOUR_USERNAME/AnimeReactDownloadHelper.git

# Push your code to GitHub
git branch -M main
git push -u origin main
```

## Step 3: Verify

1. Go to your repository on GitHub
2. You should see all your files and commit history
3. The README.md should be displayed on the repository homepage

## Optional: Set Up GitHub Actions

If you want to add CI/CD, you can create workflows in `.github/workflows/` directory.

## Troubleshooting

- **Authentication issues**: Make sure you have GitHub credentials configured
  - For HTTPS: Use a Personal Access Token
  - For SSH: Set up SSH keys in your GitHub account settings

- **Remote already exists**: If you get an error about remote already existing:
  ```bash
  git remote remove origin
  git remote add origin <your-repo-url>
  ```



