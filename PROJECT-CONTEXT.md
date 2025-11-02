# RitOrder Project Context

## Project Overview

**RitOrder** is a Shopify app for order management, analytics, and reordering functionality. It provides merchants with a comprehensive dashboard to track orders, manage widgets, and generate pick & pack lists for fulfillment operations.

## 🏗️ Architecture

### Technology Stack
- **Backend**: Node.js with Express.js
- **Frontend**: Vanilla HTML/CSS/JavaScript with Shopify App Bridge
- **Database**: In-memory storage (Map objects) - *Production ready for MongoDB/PostgreSQL*
- **Testing**: Puppeteer for automated UI testing
- **Authentication**: Shopify OAuth 2.0 flow

### Core Dependencies
```json
{
  "express": "^5.1.0",
  "axios": "^1.12.2", 
  "puppeteer": "^24.22.3",
  "cors": "^2.8.5",
  "dotenv": "^17.2.3",
  "cookie-parser": "^1.4.7"
}
```

## 📁 Project Structure

```
ritorder-app/
├── server/
│   ├── index.js              # Main Express server & API endpoints
│   ├── app.html              # Single-page dashboard application
│   ├── package.json          # Dependencies and scripts
│   ├── STORE-SETUP.md        # Store configuration guide
│   ├── test-*.js             # Comprehensive test suite (28+ files)
│   └── verify-real-data.js   # Data validation utilities
```

## 🔌 API Endpoints

### Authentication & Setup
- `GET /` - Root installation endpoint
- `GET /auth` - OAuth initiation 
- `GET /auth/callback` - OAuth callback handler
- `GET /dashboard` - Main dashboard view

### Core API Routes
- `GET /api/orders/stats` - Order statistics and analytics
- `GET /api/orders/details` - Detailed order information with pagination
- `GET /api/pick-pack-list` - Generate fulfillment lists
- `GET /api/widgets/config` - Widget configuration management
- `POST /api/widgets/config` - Save widget configurations
- `DELETE /api/widgets/config/:type/:index` - Remove widgets

### Utility Endpoints
- `POST /webhooks/verify` - Webhook verification
- `GET /health` - Health check endpoint

## 🎯 Key Features

### 1. Analytics Dashboard
- **Real-time order statistics** with live data integration
- **Customizable widgets** with drag-and-drop reordering
- **Smart filtering** by date ranges, fulfillment status, customer types
- **Split view modes** for comparative analysis
- **Cross-type widget reordering** across different categories

### 2. Order Management
- **Order detection and classification** (regular, scheduled, subscription)
- **Customer grouping** with pickup order management
- **Product variant tracking** for inventory insights
- **Tag-based filtering** and priority highlighting

### 3. Pick & Pack Lists
- **Printable checklists** grouped by fulfillment type
- **Product grouping** for efficient inventory management
- **Customer pickup coordination** with contact information
- **Priority order highlighting** based on tags and dates

### 4. Widget System
- **Dynamic widget creation** from order data
- **Real-time data binding** with live updates
- **Customizable layouts** with responsive design
- **Cross-type reordering** capability across widget categories

## 🏪 Store Configuration

### Multi-Store Support
The app supports easy switching between production and development environments:

**Production Store**: `146b16-2.myshopify.com`
- Live business operations
- Real customer data
- Production analytics

**Development Store**: `ritual-store-2.myshopify.com`  
- Testing environment
- Sample data
- Feature development

### Quick Store Switching
Update one line in each file:
```javascript
// In both index.js (~line 167) and app.html (~line 852)
const CURRENT_STORE = 'production'; // or 'development'
```

## 🔐 Authentication & Security

### OAuth Flow
1. **Installation**: User visits app URL with shop parameter
2. **Authorization**: Redirects to Shopify OAuth with required scopes
3. **Token Exchange**: Exchanges authorization code for access token
4. **Storage**: Stores access token in memory (production: database)

### Required Scopes
- `read_orders` - Access order data
- `read_customers` - Customer information
- `read_products` - Product details for widgets

### Security Features
- **HMAC verification** for webhook authenticity
- **Shop parameter validation** to prevent unauthorized access
- **Token-based authentication** for API requests
- **CORS configuration** for cross-origin security

## 🧪 Testing Infrastructure

### Test Coverage (28+ Test Files)
- **OAuth Flow Testing**: `test-oauth-flow.js`, `test-oauth-now.js`
- **Feature Testing**: `test-final-features.js`, `test-enhanced-features.js`
- **Integration Testing**: `test-integration.js`, `test-complete.js`
- **UI/UX Testing**: `test-navigation-ux.js`, `test-final-ux.js`
- **Widget Testing**: `test-widgets.js`, `test-reordering.js`
- **Data Testing**: `test-real-data.js`, `verify-real-data.js`
- **API Testing**: `test-orders-api.js`, `test-order-access.js`
- **Layout Testing**: `test-compact-layout.js`, `test-product-summary.js`

### Testing Commands
```bash
npm run dev          # Development server with nodemon
npm start           # Production server
node test-*.js      # Run specific test files
```

## 💾 Data Management

### In-Memory Storage
Current implementation uses Map objects for:
- **Access Tokens**: `accessTokenStore.clear()` on restart
- **Widget Configurations**: `widgetConfigStore` for user preferences

### Data Flow
1. **API Requests** → Shopify REST API via axios
2. **Data Processing** → Server-side transformation and filtering
3. **Client Updates** → Real-time dashboard updates via fetch
4. **Configuration Persistence** → Widget settings stored server-side

### Scheduled Orders Detection
```javascript
function detectScheduledOrder(order) {
  // Detects orders with fulfillment_status === 'scheduled'
  // Extracts scheduled dates from fulfillments
  // Returns structured scheduled order data
}
```

## 🎨 Frontend Architecture

### Single Page Application
- **Tabbed Interface**: Analytics, Pick & Pack Lists
- **Dynamic Content Loading**: Fetch-based content updates
- **Responsive Design**: Mobile-friendly layout
- **Real-time Updates**: Live data refresh capabilities

### Key Frontend Components
- **Dashboard Controller**: Main application logic
- **Widget Manager**: Dynamic widget creation and management
- **Filter System**: Date range and status filtering
- **Modal System**: Configuration panels and overlays

### Shopify App Bridge Integration
```javascript
appBridge = window.AppBridge.createApp({
  apiKey: 'API_KEY',
  host: btoa(shop + '/admin')
});
```

## 🚀 Deployment & Operations

### Environment Variables
```bash
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_WEBHOOK_SECRET=your_webhook_secret
```

### Development Workflow
1. **Local Development**: `npm run dev` with ngrok tunnel
2. **Store Installation**: Visit installation URL with shop parameter
3. **Testing**: Run test suite for feature validation
4. **Deployment**: Update environment variables and restart

### Performance Considerations
- **Pagination**: Large order sets handled with pagination
- **Caching**: Widget configurations cached in memory
- **Rate Limiting**: Respects Shopify API rate limits
- **Error Handling**: Comprehensive error logging and recovery

## 🔧 Development Guidelines

### Code Patterns
- **Modular Functions**: Clear separation of concerns
- **Error Handling**: Try-catch blocks with detailed logging  
- **API Consistency**: Standardized response formats
- **Configuration Management**: Environment-based settings

### Adding New Features
1. **Plan**: Follow `-q plan` methodology for consistency
2. **Test**: Create corresponding test file
3. **Implement**: Follow existing patterns and conventions
4. **Validate**: Run test suite and manual verification

### Common Tasks
- **Widget Creation**: Extend widget configuration system
- **API Enhancement**: Add new Shopify API integrations
- **UI Improvements**: Enhance dashboard components
- **Testing**: Expand automated test coverage

## 📋 Current Status

### Completed Features ✅
- Full OAuth implementation with token management
- Analytics dashboard with real-time data
- Widget system with cross-type reordering
- Pick & pack list generation
- Multi-store configuration support
- Comprehensive test suite

### Production Readiness 🎯
- **Database Migration**: Replace in-memory storage with persistent database
- **Domain Setup**: Move from ngrok to permanent domain
- **Error Monitoring**: Implement logging and monitoring solutions
- **Performance Optimization**: Add caching and rate limiting enhancements

## 🔄 Quick Start Commands

### Development
```bash
npm run dev              # Start development server
node test-complete.js    # Run comprehensive tests
node verify-real-data.js # Validate data integration
```

### Store Setup
1. Update `CURRENT_STORE` in `index.js` and `app.html`
2. Restart server: `npm run dev`
3. Install via: `https://your-domain.ngrok.io/?shop=your-store.myshopify.com`
4. Complete OAuth flow
5. Access dashboard via Shopify Admin → Apps → RitOrder

---

*This context file provides the essential information needed to quickly understand and work with the RitOrder project. For specific implementation details, refer to the individual files and test cases.*