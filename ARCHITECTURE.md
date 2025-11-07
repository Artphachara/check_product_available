# Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         User's Browser                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Web Interface (HTML/CSS/JS)                  │  │
│  │  • Add/Remove Products                                    │  │
│  │  • Configure Settings                                     │  │
│  │  • Register LINE Account                                  │  │
│  │  • Real-time Status Updates (SSE)                         │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Render Web Service                           │
│                  (Node.js Application)                          │
│  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  │
│  ┃                    Express Server                         ┃  │
│  ┃  ┌─────────────────────────────────────────────────────┐ ┃  │
│  ┃  │              API Endpoints                          │ ┃  │
│  ┃  │  • /api/products (CRUD)                             │ ┃  │
│  ┃  │  • /api/config (Settings)                           │ ┃  │
│  ┃  │  • /api/line/register (Registration)                │ ┃  │
│  ┃  │  • /api/line/status (Check status)                  │ ┃  │
│  ┃  │  • /api/events (SSE stream)                         │ ┃  │
│  ┃  │  • /webhook/line (LINE webhook)                     │ ┃  │
│  ┃  └─────────────────────────────────────────────────────┘ ┃  │
│  ┃                                                           ┃  │
│  ┃  ┌─────────────────────────────────────────────────────┐ ┃  │
│  ┃  │           Core Services                             │ ┃  │
│  ┃  │  ┌──────────────────────────────────────────────┐  │ ┃  │
│  ┃  │  │  Monitor Service                             │  │ ┃  │
│  ┃  │  │  • Periodic product checks (cron)            │  │ ┃  │
│  ┃  │  │  • Status change detection                   │  │ ┃  │
│  ┃  │  │  • Event emission                            │  │ ┃  │
│  ┃  │  └──────────────────────────────────────────────┘  │ ┃  │
│  ┃  │  ┌──────────────────────────────────────────────┐  │ ┃  │
│  ┃  │  │  Scraper Service                             │  │ ┃  │
│  ┃  │  │  • Fetch product pages                       │  │ ┃  │
│  ┃  │  │  • Parse HTML                                │  │ ┃  │
│  ┃  │  │  • Extract availability status               │  │ ┃  │
│  ┃  │  └──────────────────────────────────────────────┘  │ ┃  │
│  ┃  │  ┌──────────────────────────────────────────────┐  │ ┃  │
│  ┃  │  │  Webhook Handler                             │  │ ┃  │
│  ┃  │  │  • Verify LINE signatures                    │  │ ┃  │
│  ┃  │  │  • Process follow/unfollow events            │  │ ┃  │
│  ┃  │  │  • Generate registration codes               │  │ ┃  │
│  ┃  │  └──────────────────────────────────────────────┘  │ ┃  │
│  ┃  │  ┌──────────────────────────────────────────────┐  │ ┃  │
│  ┃  │  │  Registration Service                        │  │ ┃  │
│  ┃  │  │  • Manage registration codes                 │  │ ┃  │
│  ┃  │  │  • Link users to sessions                    │  │ ┃  │
│  ┃  │  │  • Code expiry cleanup                       │  │ ┃  │
│  ┃  │  └──────────────────────────────────────────────┘  │ ┃  │
│  ┃  │  ┌──────────────────────────────────────────────┐  │ ┃  │
│  ┃  │  │  LINE Messaging Client                       │  │ ┃  │
│  ┃  │  │  • Send push messages                        │  │ ┃  │
│  ┃  │  │  • Send welcome messages                     │  │ ┃  │
│  ┃  │  │  • Send product notifications                │  │ ┃  │
│  ┃  │  └──────────────────────────────────────────────┘  │ ┃  │
│  ┃  │  ┌──────────────────────────────────────────────┐  │ ┃  │
│  ┃  │  │  Storage Service                             │  │ ┃  │
│  ┃  │  │  • Persist products                          │  │ ┃  │
│  ┃  │  │  • Store configuration                       │  │ ┃  │
│  ┃  │  │  • Manage LINE user data                     │  │ ┃  │
│  ┃  │  └──────────────────────────────────────────────┘  │ ┃  │
│  ┃  └─────────────────────────────────────────────────────┘ ┃  │
│  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Data Storage (JSON File)                     │  │
│  │  • products.json                                          │  │
│  │    - Monitored products                                   │  │
│  │    - Configuration                                        │  │
│  │    - LINE credentials                                     │  │
│  │    - Registered users                                     │  │
│  │    - Pending registrations                                │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────┬────────────────────────────────┬─────────────────┘
             │                                │
             │ HTTPS                          │ HTTPS
             ▼                                ▼
┌─────────────────────────┐    ┌──────────────────────────────┐
│   Toylaxy.com           │    │   LINE Platform              │
│   (Target Website)      │    │                              │
│  • Product pages        │    │  ┌────────────────────────┐  │
│  • Availability status  │    │  │  Messaging API         │  │
│                         │    │  │  • Push messages       │  │
└─────────────────────────┘    │  │  • Webhook events      │  │
                               │  └────────────────────────┘  │
                               │  ┌────────────────────────┐  │
                               │  │  Official Account      │  │
                               │  │  • User follows        │  │
                               │  │  • Receive messages    │  │
                               │  └────────────────────────┘  │
                               └──────────────────────────────┘
                                              │
                                              │ LINE App
                                              ▼
                               ┌──────────────────────────────┐
                               │      User's Phone            │
                               │  ┌────────────────────────┐  │
                               │  │     LINE App           │  │
                               │  │  • Follow OA           │  │
                               │  │  • Receive code        │  │
                               │  │  • Get notifications   │  │
                               │  └────────────────────────┘  │
                               └──────────────────────────────┘
```

## Data Flow

### 1. Product Monitoring Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    Monitoring Cycle                         │
└─────────────────────────────────────────────────────────────┘

1. Cron Job Triggers (every N seconds)
   ↓
2. Monitor Service → Scraper Service
   ↓
3. Scraper fetches product page from Toylaxy
   ↓
4. Parse HTML and extract availability status
   ↓
5. Compare with previous status
   ↓
6. If status changed:
   ├─→ Emit SSE event to web clients
   ├─→ Send LINE notification to registered users
   └─→ Update storage
```

### 2. LINE Registration Flow

```
┌─────────────────────────────────────────────────────────────┐
│                  Registration Process                       │
└─────────────────────────────────────────────────────────────┘

1. User adds Official Account on LINE
   ↓
2. LINE Platform sends "follow" webhook event
   ↓
3. Webhook Handler receives and verifies signature
   ↓
4. Registration Service generates 6-char code
   ↓
5. Store pending registration (expires in 10 min)
   ↓
6. LINE Messaging Client sends welcome message with code
   ↓
7. User enters code in web interface
   ↓
8. API validates code and links session to LINE User ID
   ↓
9. User is now registered and will receive notifications
```

### 3. Notification Flow

```
┌─────────────────────────────────────────────────────────────┐
│              Product Available Notification                 │
└─────────────────────────────────────────────────────────────┘

1. Monitor detects product became available
   ↓
2. Get list of registered users from Registration Service
   ↓
3. For each registered user:
   ├─→ LINE Messaging Client sends push message
   └─→ Message includes product name, URL, and timestamp
   ↓
4. User receives notification on LINE app
   ↓
5. User can click link to purchase product
```

### 4. Webhook Event Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    Webhook Processing                       │
└─────────────────────────────────────────────────────────────┘

LINE Platform → POST /webhook/line
   ↓
1. Extract x-line-signature header
   ↓
2. Verify signature using Channel Secret (HMAC-SHA256)
   ↓
3. If invalid → Return 401 Unauthorized
   ↓
4. If valid → Process events:
   ├─→ "follow" event:
   │   ├─→ Generate registration code
   │   ├─→ Create pending registration
   │   ├─→ Register user
   │   └─→ Send welcome message
   │
   └─→ "unfollow" event:
       └─→ Unregister user
   ↓
5. Return 200 OK to LINE Platform
```

## Component Responsibilities

### Frontend (Browser)
- **Purpose:** User interface for managing products and settings
- **Technologies:** HTML, CSS, Vanilla JavaScript
- **Key Features:**
  - Product management (add/remove)
  - Real-time status updates via SSE
  - LINE registration interface
  - Configuration management

### Backend (Node.js/Express)
- **Purpose:** Core application logic and API
- **Technologies:** Node.js, Express
- **Key Features:**
  - RESTful API endpoints
  - SSE event streaming
  - LINE webhook handling
  - Product monitoring orchestration

### Monitor Service
- **Purpose:** Periodic product availability checking
- **Technologies:** node-cron
- **Key Features:**
  - Scheduled checks
  - Status change detection
  - Event emission

### Scraper Service
- **Purpose:** Extract product availability from web pages
- **Technologies:** axios, cheerio
- **Key Features:**
  - HTTP requests
  - HTML parsing
  - Status extraction

### LINE Messaging Client
- **Purpose:** Send messages via LINE Messaging API
- **Technologies:** Native HTTPS module
- **Key Features:**
  - Push message sending
  - Welcome messages
  - Product notifications

### Webhook Handler
- **Purpose:** Process LINE webhook events
- **Technologies:** crypto (for signature verification)
- **Key Features:**
  - Signature verification
  - Event routing
  - Follow/unfollow handling

### Registration Service
- **Purpose:** Manage user registration and codes
- **Technologies:** In-memory + persistent storage
- **Key Features:**
  - Code generation
  - Code validation
  - User registration
  - Code expiry cleanup

### Storage Service
- **Purpose:** Data persistence
- **Technologies:** File system (JSON)
- **Key Features:**
  - Product storage
  - Configuration storage
  - LINE user data
  - Atomic writes

## Security Considerations

### Webhook Security
- **Signature Verification:** All webhook requests verified using HMAC-SHA256
- **HTTPS Required:** LINE only sends webhooks to HTTPS endpoints
- **Request Validation:** Validate request structure and content

### Credential Management
- **Environment Variables:** Sensitive data stored in env vars (production)
- **No Git Commits:** Credentials never committed to repository
- **Secure Storage:** Local storage encrypted at rest (Render)

### Session Management
- **Session Cookies:** Secure, HTTP-only cookies for session management
- **Code Expiry:** Registration codes expire after 10 minutes
- **Cleanup:** Periodic cleanup of expired codes

### API Security
- **Input Validation:** All user inputs validated
- **URL Validation:** Only Toylaxy.com URLs accepted
- **Rate Limiting:** Consider implementing for production

## Deployment Architecture (Render)

```
┌─────────────────────────────────────────────────────────────┐
│                      Render Platform                        │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Web Service Instance                     │  │
│  │  • Auto-scaling                                       │  │
│  │  • Health checks                                      │  │
│  │  │  • Automatic HTTPS                                 │  │
│  │  • Environment variables                              │  │
│  │  • Persistent disk (paid plans)                       │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Load Balancer                            │  │
│  │  • SSL termination                                    │  │
│  │  • Request routing                                    │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Logging & Monitoring                     │  │
│  │  • Application logs                                   │  │
│  │  • Metrics                                            │  │
│  │  • Alerts                                             │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **HTTP Client:** axios
- **HTML Parser:** cheerio
- **Scheduler:** node-cron
- **Testing:** Jest, Supertest

### Frontend
- **HTML5:** Semantic markup
- **CSS3:** Modern styling with flexbox/grid
- **JavaScript:** ES6+ vanilla JavaScript
- **SSE:** Server-Sent Events for real-time updates

### External Services
- **LINE Messaging API:** Push notifications
- **Toylaxy.com:** Product availability source
- **Render:** Hosting platform

### Data Storage
- **Format:** JSON
- **Location:** File system
- **Structure:**
  ```json
  {
    "products": [...],
    "config": {...},
    "lineMessaging": {...},
    "lineUsers": {
      "registered": [...],
      "pending": [...]
    }
  }
  ```

## Performance Considerations

### Monitoring Efficiency
- **Configurable Interval:** 30-300 seconds
- **Concurrent Checks:** All products checked in parallel
- **Error Handling:** Failed checks don't block others

### Resource Usage
- **Memory:** ~50-100 MB (typical)
- **CPU:** Low (mostly I/O bound)
- **Network:** Depends on check frequency and product count

### Scalability
- **Current Limit:** 5 products per instance
- **Horizontal Scaling:** Multiple instances with shared storage
- **Vertical Scaling:** Increase resources for more products

## Future Enhancements

### Potential Improvements
- Database integration (PostgreSQL, MongoDB)
- User authentication and multi-user support
- Product categories and filtering
- Historical data and analytics
- Email notifications
- Mobile app
- Support for multiple e-commerce sites
- Advanced scraping with JavaScript rendering
- Webhook retry mechanism
- Rate limiting and throttling
- Caching layer (Redis)
- Message queue for notifications (RabbitMQ, SQS)
