# RitOrder Store Configuration

## Quick Store Switching

To switch between your production and development stores, update **one line** in each file:

### Frontend (app.html)
```javascript
// Line ~852: Change CURRENT_STORE value
const CURRENT_STORE = 'production';  // or 'development'
```

### Backend (index.js)  
```javascript
// Line ~167: Change CURRENT_STORE value
const CURRENT_STORE = 'production';  // or 'development'
```

## Store Configurations

**Production Store:** `146b16-2.myshopify.com`
- Your real business store
- Real customers and orders
- Live data for operations

**Development Store:** `ritual-store-2.myshopify.com`  
- Testing and development
- Sample data for testing features
- Safe environment for changes

## Installation URLs

### Production Store
```
https://preponderantly-cornucopiate-avis.ngrok-free.dev/?shop=146b16-2.myshopify.com
```

### Development Store
```
https://preponderantly-cornucopiate-avis.ngrok-free.dev/?shop=ritual-store-2.myshopify.com
```

## Quick Setup Steps

1. **Choose store**: Edit `CURRENT_STORE` in both files
2. **Restart server**: `npm run dev` (if needed)
3. **Install app**: Visit the installation URL above
4. **Authorize**: Grant permissions through OAuth
5. **Use dashboard**: Access via Shopify Admin → Apps → RitOrder

## Features Available on Both Stores

✅ **Analytics Dashboard**
- Real-time order statistics
- Customizable widgets with cross-type reordering
- Smart filtering and split view modes

✅ **Pick & Pack Lists**  
- Printable checklists grouped by fulfillment type
- Product grouping for inventory management
- Customer grouping for pickup orders
- Tag highlighting for priority orders

✅ **Real Data Integration**
- Live order counts and customer names
- Real product variants for widget configuration
- Subscription month tracking from order tags

## Production Deployment Notes

- **Database**: Currently uses memory storage (resets on restart)
- **Domain**: Using ngrok (temporary) - consider permanent domain for production
- **Permissions**: Protected customer data approval already configured
- **Performance**: Optimized for high order volumes with pagination

---

**Quick Switch Example:**
```javascript
// For production use:
const CURRENT_STORE = 'production';

// For development/testing:
const CURRENT_STORE = 'development';
```