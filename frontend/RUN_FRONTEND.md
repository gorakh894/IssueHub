# 🚀 Run Frontend Locally

## Quick Start

### Option 1: Using PowerShell Script (Recommended)

```powershell
# Navigate to frontend directory
cd C:\Users\Gorakh` Hembade\Downloads\IssueHub\frontend

# Install dependencies (first time only)
npm install

# Start development server
npm run dev
```

### Option 2: One-Line Command

```powershell
cd C:\Users\Gorakh` Hembade\Downloads\IssueHub\frontend; npm install; npm run dev
```

## Access Application

Once the server starts, you'll see:
```
VITE v5.1.4  ready in 500 ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

**Open your browser:** http://localhost:5173

## What You'll See

1. **Landing Page** - Beautiful homepage with features and CTA
2. **Login Page** - Modern login with quick test buttons
3. **Dashboard** - Role-based dashboards for different users

## Quick Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@issuehub.com | admin123 |
| Manager | manager@issuehub.com | manager123 |
| Employee | employee1@issuehub.com | emp123 |
| Technician | tech1@issuehub.com | tech123 |

## Troubleshooting

### Port 5173 Already in Use

```powershell
# Find and kill the process
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### Module Not Found Errors

```powershell
# Reinstall dependencies
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
```

### API Connection Issues

Check `.env` file has:
```env
VITE_API_BASE_URL=http://localhost:8080/api
```

## Development Tips

- **Hot Reload**: Save any file and browser auto-refreshes
- **DevTools**: Press F12 to see console and network requests
- **Tailwind**: All styling uses Tailwind CSS classes

## Project Structure

```
frontend/
├── src/
│   ├── pages/
│   │   ├── LandingPage.jsx       ← NEW! Beautiful landing page
│   │   ├── auth/                  ← Login & Register
│   │   ├── employee/              ← Employee dashboard & features
│   │   ├── manager/               ← Manager dashboard & features
│   │   ├── technician/            ← Technician dashboard & features
│   │   └── common/                ← Shared pages (Profile, Notifications)
│   ├── components/                ← Reusable components
│   ├── services/                  ← API services
│   ├── context/                   ← Auth context
│   └── utils/                     ← Utility functions
├── .env                           ← Environment configuration
└── package.json                   ← Dependencies

```

## Next Steps

1. Start frontend: `npm run dev`
2. Open: http://localhost:5173
3. Explore landing page
4. Click "Get Started" or "Login"
5. Use quick login buttons to test different roles

Enjoy! 🎉
