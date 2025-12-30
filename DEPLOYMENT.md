# Deployment Guide

This document describes how to deploy ImageForge to different hosting platforms.

## Quick Deploy Options

### 🚀 Netlify (Recommended)

**Easiest deployment option with automatic builds.**

1. **Push to GitHub**
   ```bash
   git push origin main
   ```

2. **Connect to Netlify**
   - Go to [netlify.com](https://netlify.com)
   - Click "New site from Git"
   - Select your GitHub repository
   - Build settings are auto-detected from `netlify.toml`
   - Click "Deploy site"

3. **Configuration**
   - Already configured via `netlify.toml`
   - Build command: `npm run build`
   - Publish directory: `build/`
   - Node version: 18

4. **Environment Variables**
   - Go to Site settings > Build & deploy > Environment
   - Add any required variables

5. **Custom Domain**
   - Go to Domain settings
   - Add your custom domain
   - Configure DNS records

**Result:** Your app is live at `https://your-site.netlify.app`

---

### ⚡ Vercel

**Zero-config deployment with excellent SvelteKit support.**

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Deploy**
   ```bash
   vercel
   ```

3. **Follow the prompts**
   - Confirm project settings
   - Select production environment
   - Vercel automatically detects SvelteKit

4. **Configuration**
   - Already configured via `vercel.json`
   - Builds automatically on git push

**Result:** Your app is live at `https://your-project.vercel.app`

**Advanced:**
   ```bash
   # Preview deployment
   vercel --prod
   
   # View logs
   vercel logs
   ```

---

### 🐳 Docker (Self-hosted)

**Deploy on your own server or VPS.**

1. **Build Docker Image**
   ```bash
   docker build -t imageforge:latest .
   ```

2. **Run Container**
   ```bash
   docker run -p 3000:3000 imageforge:latest
   ```

3. **Push to Docker Hub**
   ```bash
   docker tag imageforge:latest yourusername/imageforge:latest
   docker push yourusername/imageforge:latest
   ```

4. **Deploy with Docker Compose**
   ```yaml
   version: '3.8'
   services:
     imageforge:
       image: yourusername/imageforge:latest
       ports:
         - "3000:3000"
       environment:
         NODE_ENV: production
   ```

**Run Compose:**
   ```bash
   docker-compose up -d
   ```

---

### AWS

**Deploy on AWS EC2 or Elastic Beanstalk.**

#### EC2 Option:

1. **Create EC2 Instance**
   - Ubuntu 22.04 LTS
   - t3.medium or larger

2. **SSH into Instance**
   ```bash
   ssh -i your-key.pem ubuntu@your-instance-ip
   ```

3. **Setup Node.js**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

4. **Clone and Deploy**
   ```bash
   git clone https://github.com/yourusername/pwa-image-processor.git
   cd pwa-image-processor
   npm install
   npm run build
   npm run preview
   ```

5. **Use PM2 for Process Management**
   ```bash
   sudo npm install -g pm2
   pm2 start "npm run preview"
   pm2 startup
   pm2 save
   ```

6. **Setup Nginx Reverse Proxy**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

7. **Setup SSL with Certbot**
   ```bash
   sudo apt-get install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

---

### Google Cloud Run

**Serverless deployment with automatic scaling.**

1. **Create Google Cloud Project**
   ```bash
   gcloud projects create imageforge-app
   gcloud config set project imageforge-app
   ```

2. **Build Container**
   ```bash
   gcloud builds submit --tag gcr.io/imageforge-app/imageforge
   ```

3. **Deploy to Cloud Run**
   ```bash
   gcloud run deploy imageforge \
     --image gcr.io/imageforge-app/imageforge \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated
   ```

4. **Custom Domain**
   ```bash
   gcloud run deploy imageforge \
     --domain your-domain.com
   ```

---

### Azure App Service

**Deploy to Microsoft Azure.**

1. **Install Azure CLI**
   ```bash
   # macOS
   brew install azure-cli
   
   # Windows
   choco install azure-cli
   ```

2. **Login**
   ```bash
   az login
   ```

3. **Create Resource Group**
   ```bash
   az group create \
     --name imageforge-rg \
     --location eastus
   ```

4. **Create App Service Plan**
   ```bash
   az appservice plan create \
     --name imageforge-plan \
     --resource-group imageforge-rg \
     --sku B1 \
     --is-linux
   ```

5. **Create Web App**
   ```bash
   az webapp create \
     --resource-group imageforge-rg \
     --plan imageforge-plan \
     --name imageforge-app \
     --runtime "NODE|18-lts"
   ```

6. **Deploy from Git**
   ```bash
   az webapp deployment source config-zip \
     --resource-group imageforge-rg \
     --name imageforge-app \
     --src deploy.zip
   ```

---

## Environment Setup

### Required Environment Variables

None required for basic deployment.

### Optional Configuration

Create `.env` file:

```env
VITE_APP_TITLE=ImageForge
VITE_MAX_IMAGE_SIZE=50000000
VITE_CACHE_NAME=imageforge-v1
```

---

## Database Setup (Optional)

ImageForge uses IndexedDB (browser-only) by default, no server database needed.

For future cloud storage integration:

```bash
# Supabase example
npm install @supabase/supabase-js

# Firebase example
npm install firebase
```

---

## Monitoring

### Netlify Analytics

- Built-in analytics dashboard
- View performance metrics
- Monitor uptime

### Vercel Analytics

- Automatic performance tracking
- Real User Monitoring (RUM)
- Web Vitals integration

### Google Analytics

```typescript
// Add to src/app.html
<script async src="https://www.googletagmanager.com/gtag/js?id=GA_ID"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'GA_ID');
</script>
```

---

## CI/CD Pipeline

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Netlify

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm install
      - run: npm run build
      - uses: netlify/actions/build@master
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ secrets.NETLIFY_SITE_ID }}
```

---

## Performance Optimization

### Build Optimization

```bash
# Enable WASM
npm run build:wasm

# Minify build
npm run build

# Check bundle size
npm install -g size-limit
size-limit
```

### Caching Headers

```nginx
# Cache static assets for 1 year
location ~* \.(js|css|png|jpg|jpeg|gif|svg|woff2|ttf|eot)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}

# Don't cache HTML
location ~* \.html$ {
    expires 0;
    add_header Cache-Control "no-cache, no-store, must-revalidate";
}
```

---

## Troubleshooting

### Build Fails

```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install

# Check Node version
node --version  # Should be 18+

# Check build output
npm run build
```

### High Memory Usage

- Check for memory leaks
- Reduce image processing size
- Use WASM instead of JavaScript

### Slow Performance

- Enable gzip compression
- Use CDN
- Optimize images
- Check Service Worker cache

---

## Rollback

### Netlify
- Go to Deploys section
- Click on previous deployment
- Click "Publish deploy"

### Vercel
- Go to Deployments
- Click "..." on previous deployment
- Select "Promote to Production"

---

## Production Checklist

- [ ] Update domain name
- [ ] Configure SSL certificate
- [ ] Setup monitoring
- [ ] Configure backups
- [ ] Setup error tracking (Sentry)
- [ ] Configure analytics
- [ ] Test all features
- [ ] Verify Service Worker
- [ ] Test offline functionality
- [ ] Check PWA installability

---

For support and issues, see the main [README.md](./README.md).
