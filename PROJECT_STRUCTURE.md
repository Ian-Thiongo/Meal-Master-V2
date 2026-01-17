# Meal Master V2 - Project Structure

A full-stack meal planning and nutrition tracking application with Flask backend and Next.js frontend.

```
meal-master-v2/
├── CLAUDE.md                    # Project documentation
├── PROJECT_STRUCTURE.md         # This file
│
├── backend/                     # Flask Backend (Python)
│   ├── .env                     # Environment variables
│   ├── app.py                   # Application entry point
│   ├── app/
│   │   ├── __init__.py          # App factory
│   │   ├── config.py            # Configuration settings
│   │   ├── extensions.py        # Flask extensions
│   │   ├── meal_master.db       # SQLite database
│   │   │
│   │   ├── api/                 # API Routes
│   │   │   ├── __init__.py
│   │   │   ├── auth.py          # Authentication endpoints
│   │   │   ├── foods.py         # Food/nutrition endpoints
│   │   │   ├── meals.py         # Meal management endpoints
│   │   │   ├── oauth.py         # OAuth integration
│   │   │   └── payments.py      # Payment processing
│   │   │
│   │   ├── models/              # Database Models
│   │   │   ├── __init__.py
│   │   │   ├── models.py        # Core data models
│   │   │   └── subscription.py  # Subscription models
│   │   │
│   │   ├── services/            # Business Logic
│   │   │   ├── __init__.py
│   │   │   ├── email_service.py # Email functionality
│   │   │   ├── payment_service.py
│   │   │   ├── search_service.py
│   │   │   └── tdee_service.py  # TDEE calculations
│   │   │
│   │   └── utils/               # Utility functions
│   │
│   ├── data/                    # Data files
│   └── workers/                 # Background workers
│       ├── __init__.py
│       └── tasks/               # Celery/background tasks
│
├── frontend/                    # Legacy Vite Frontend (React)
│   ├── index.html
│   ├── vite.config.js
│   ├── public/
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── api/
│       ├── assets/
│       ├── components/
│       ├── contexts/
│       ├── hooks/
│       ├── lib/
│       ├── pages/
│       └── styles/
│
└── frontend-next/               # Next.js Frontend (Current)
    ├── .env.local               # Environment variables
    ├── .gitignore
    ├── README.md
    ├── package.json
    ├── package-lock.json
    ├── next.config.mjs
    ├── eslint.config.mjs
    ├── jsconfig.json
    ├── postcss.config.mjs
    │
    ├── public/                  # Static assets
    │   ├── file.svg
    │   ├── globe.svg
    │   ├── next.svg
    │   ├── vercel.svg
    │   └── window.svg
    │
    └── src/
        ├── app/                 # Next.js App Router
        │   ├── layout.js        # Root layout
        │   ├── page.js          # Landing page
        │   ├── globals.css      # Global styles
        │   ├── favicon.ico
        │   │
        │   ├── (auth)/          # Auth routes (public)
        │   │   ├── login/
        │   │   │   └── page.js
        │   │   └── signup/
        │   │       └── page.js
        │   │
        │   ├── (protected)/     # Protected routes
        │   │   ├── layout.js    # Protected layout wrapper
        │   │   ├── dashboard/
        │   │   │   └── page.js
        │   │   ├── profile/
        │   │   │   └── page.js
        │   │   └── search/
        │   │       └── page.js
        │   │
        │   ├── checkout/        # Checkout flow
        │   │   └── page.js
        │   │
        │   └── pricing/         # Pricing page
        │       └── page.js
        │
        ├── components/          # React Components
        │   ├── Providers.jsx    # Context providers
        │   ├── layout/          # Layout components
        │   ├── motion/          # Animation components
        │   └── ui/              # UI components
        │
        ├── context/             # React Context providers
        │
        ├── hooks/               # Custom React hooks
        │   ├── useAuth.js       # Authentication hook
        │   └── useQueries.js    # React Query hooks
        │
        ├── lib/                 # Utilities & configuration
        │   ├── api.js           # API client
        │   └── queryClient.js   # React Query config
        │
        └── styles/              # Additional styles
```

## Tech Stack

### Backend
- **Framework**: Flask (Python)
- **Database**: SQLite
- **Authentication**: JWT + OAuth
- **Payments**: Integrated payment service
- **Email**: Email service integration

### Frontend (Next.js)
- **Framework**: Next.js 14+ (App Router)
- **Language**: JavaScript
- **State Management**: React Query
- **Styling**: CSS / PostCSS
- **Authentication**: Custom hooks

### Frontend (Legacy Vite)
- **Framework**: React + Vite
- **Styling**: CSS modules
