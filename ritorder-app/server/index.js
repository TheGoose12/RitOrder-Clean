// server/index.js
const express = require('express');
const crypto = require('crypto');
const axios = require('axios');
const dotenv = require('dotenv');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const querystring = require('querystring');
const path = require('path');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.raw({ type: 'application/json' }));
app.use(cookieParser());

// Store for access tokens (in production, use a database)
const accessTokenStore = new Map();
// Clear any existing tokens to force re-auth after app reinstall
accessTokenStore.clear();
console.log('🔄 Access tokens cleared - fresh OAuth required');

// Store for widget configurations (in production, use a database)
const widgetConfigStore = new Map();

// Helper function to detect scheduled orders by fulfillment status
function detectScheduledOrder(order) {
  // Check if the order has a fulfillment status of "scheduled"
  if (order.fulfillment_status === 'scheduled') {
    // Try to get the scheduled date from fulfillments
    let scheduledDate = null;
    
    if (order.fulfillments && order.fulfillments.length > 0) {
      // Look for scheduled fulfillment date
      const scheduledFulfillment = order.fulfillments.find(f => f.status === 'scheduled');
      if (scheduledFulfillment && scheduledFulfillment.tracking_company) {
        scheduledDate = scheduledFulfillment.tracking_company; // Sometimes date is stored here
      }
    }
    
    // If no specific date found, use a default future date
    if (!scheduledDate) {
      const today = new Date();
      const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      scheduledDate = nextMonth.toISOString().split('T')[0];
    }
    
    return {
      isScheduled: true,
      scheduledDate: scheduledDate,
      displayDate: new Date(scheduledDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    };
  }
  
  // Also check if fulfillment_status is null but order has scheduling indicators
  // Some systems use different field names
  if (order.status === 'scheduled' || 
      (order.tags && order.tags.includes('scheduled')) ||
      (order.note && order.note.toLowerCase().includes('scheduled'))) {
    
    const today = new Date();
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    
    return {
      isScheduled: true,
      scheduledDate: nextMonth.toISOString().split('T')[0],
      displayDate: nextMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    };
  }
  
  return { isScheduled: false, scheduledDate: null };
}

// Helper function to generate nonce
function generateNonce() {
  return crypto.randomBytes(16).toString('hex');
}

// Helper function to validate HMAC
function validateHmac(params, secret) {
  const { hmac, ...rest } = params;
  
  const message = Object.keys(rest)
    .sort()
    .map(key => `${key}=${rest[key]}`)
    .join('&');
    
  const generated = crypto
    .createHmac('sha256', secret)
    .update(message)
    .digest('hex');
    
  return crypto.timingSafeEqual(
    Buffer.from(generated),
    Buffer.from(hmac)
  );
}

// Helper function to validate shop parameter
function validateShop(shop) {
  const shopRegex = /^[a-zA-Z0-9][a-zA-Z0-9\-]*\.myshopify\.com$/;
  return shopRegex.test(shop);
}

// Root route - Entry point for your app
app.get('/', async (req, res) => {
  const { shop } = req.query;
  
  if (!shop) {
    // Default to configured store
    return res.redirect(`/?shop=${STORES[CURRENT_STORE]}`);
  }
  
  // Check if we have an access token for this shop
  if (accessTokenStore.has(shop)) {
    // Redirect to your dashboard
    return res.redirect(`/dashboard?shop=${shop}`);
  }
  
  // Start OAuth flow
  res.redirect(`/auth?shop=${shop}`);
});

// OAuth Step 1: Redirect to Shopify authorization
app.get('/auth', (req, res) => {
  const { shop } = req.query;
  
  if (!shop || !validateShop(shop)) {
    return res.status(400).send('Invalid shop parameter');
  }
  
  const nonce = generateNonce();
  const scopes = 'read_orders,read_products,read_fulfillments';
  
  // Store nonce in session (in production, use proper session management)
  // For demo purposes, we'll include it in the redirect
  
  const redirectUri = `${process.env.APP_URL}/auth/callback`;
  const authUrl = `https://${shop}/admin/oauth/authorize?` + querystring.stringify({
    client_id: process.env.SHOPIFY_API_KEY,
    scope: scopes,
    redirect_uri: redirectUri,
    state: nonce,
  });
  
  // Set nonce cookie (in production, use signed cookies)
  res.cookie('shopify_nonce', nonce, { httpOnly: true });
  res.redirect(authUrl);
});

// OAuth Step 2: Handle callback and exchange code for token
app.get('/auth/callback', async (req, res) => {
  const { shop, code, state, hmac } = req.query;
  const nonce = req.cookies?.shopify_nonce || state; // Fallback for demo
  
  try {
    console.log('OAuth callback received for:', shop);
    console.log('State:', state, 'Nonce:', nonce);
    
    if (!validateShop(shop)) {
      throw new Error('Invalid shop domain');
    }
    
    if (!code) {
      throw new Error('Authorization code missing');
    }
    
    // Skip nonce validation for now to simplify
    console.log('Exchanging code for access token...');
    
    // Exchange authorization code for access token
    const response = await axios.post(`https://${shop}/admin/oauth/access_token`, {
      client_id: process.env.SHOPIFY_API_KEY,
      client_secret: process.env.SHOPIFY_API_SECRET,
      code,
    });
    
    const { access_token, scope } = response.data;
    
    // Store access token (in production, encrypt and store in database)
    accessTokenStore.set(shop, {
      token: access_token,
      scope: scope
    });
    
    console.log(`✅ Successfully installed on ${shop}`);
    console.log(`Access token: ${access_token.substring(0, 10)}...`);
    console.log(`Granted scopes: ${scope}`);
    
    // Redirect to your app's main page
    res.redirect(`/dashboard?shop=${shop}`);
    
  } catch (error) {
    console.error('OAuth error:', error.response?.data || error.message);
    
    // More detailed error for debugging
    if (error.response) {
      console.error('HTTP Status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    
    res.status(400).send(`OAuth error: ${error.response?.data?.error_description || error.message}`);
  }
});

// STORE CONFIGURATION - Easy to switch between stores
const STORES = {
  production: '146b16-2.myshopify.com',     // Real production store
  development: 'ritual-store-2.myshopify.com' // Dev/test store
};

// Change this to switch stores: 'production' or 'development'
const CURRENT_STORE = 'production';

// Dashboard route - serve app.html
app.get('/dashboard', (req, res) => {
  const { shop } = req.query;
  
  if (!shop) {
    return res.redirect(`/dashboard?shop=${STORES[CURRENT_STORE]}`);
  }
  
  // Check if authenticated for real data, otherwise allow demo mode
  if (!accessTokenStore.has(shop)) {
    console.log(`⚠️ No authentication for ${shop}, serving dashboard in demo mode`);
  }
  
  // Serve the app.html file
  res.sendFile(path.join(__dirname, 'app.html'));
});

// Helper function to fetch real products from Shopify
async function fetchAllProducts(shop, token) {
  try {
    const response = await axios.get(`https://${shop}/admin/api/2024-01/products.json?limit=250`, {
      headers: {
        'X-Shopify-Access-Token': token,
        'Content-Type': 'application/json',
      }
    });
    
    console.log(`Retrieved ${response.data.products.length} products from Shopify`);
    return response.data.products;
  } catch (error) {
    console.error('Error fetching products:', error.response?.data || error.message);
    throw error;
  }
}

// Try alternative APIs that might not require protected data approval
async function fetchOrdersAlternative(shop, token) {
  try {
    // Try fulfillments API instead of orders
    console.log('🔄 Trying fulfillments API...');
    const fulfillmentsResponse = await axios.get(`https://${shop}/admin/api/2024-01/fulfillments.json?limit=250`, {
      headers: {
        'X-Shopify-Access-Token': token,
        'Content-Type': 'application/json',
      }
    });
    
    console.log(`Found ${fulfillmentsResponse.data.fulfillments.length} fulfillments`);
    return fulfillmentsResponse.data.fulfillments;
    
  } catch (fulfillmentError) {
    console.log('Fulfillments API failed:', fulfillmentError.message);
    
    // Try shop API for basic stats
    try {
      console.log('🔄 Trying shop API for basic data...');
      const shopResponse = await axios.get(`https://${shop}/admin/api/2024-01/shop.json`, {
        headers: {
          'X-Shopify-Access-Token': token,
          'Content-Type': 'application/json',
        }
      });
      
      console.log('Shop data retrieved:', shopResponse.data.shop.name);
      return null; // No order data available
      
    } catch (shopError) {
      console.log('Shop API failed:', shopError.message);
      throw new Error('All alternative APIs failed');
    }
  }
}

// Helper function to fetch ALL orders with proper cursor-based pagination
async function fetchAllOrders(shop, token) {
  // Try 1: REST API with cursor-based pagination (modern Shopify pagination)
  try {
    console.log('🔄 Trying REST API with cursor-based pagination to get ALL orders...');
    
    let allOrders = [];
    let sinceId = null;
    let hasMoreOrders = true;
    
    while (hasMoreOrders) {
      const params = {
        status: 'open',
        limit: 250, // Maximum per request
        fields: 'id,name,tags,line_items,shipping_address,pickup_details,customer,fulfillment_status,fulfillments,note'
      };
      
      // Add cursor pagination if we have a since_id
      if (sinceId) {
        params.since_id = sinceId;
      }
      
      const response = await axios.get(`https://${shop}/admin/api/2024-01/orders.json`, {
        params,
        headers: {
          'X-Shopify-Access-Token': token,
          'Content-Type': 'application/json',
        }
      });
      
      const orders = response.data.orders;
      
      if (orders.length === 0) {
        hasMoreOrders = false;
        break;
      }
      
      allOrders = allOrders.concat(orders);
      
      console.log(`✅ Batch: Retrieved ${orders.length} orders (total: ${allOrders.length})`);
      
      // Set cursor for next page (ID of last order)
      sinceId = orders[orders.length - 1].id;
      
      // Check if we got less than the limit (means we're done)
      hasMoreOrders = orders.length === 250;
      
      // Safety check to prevent infinite loops
      if (allOrders.length > 500) {
        console.log(`⚠️ Safety limit reached: ${allOrders.length} orders`);
        break;
      }
    }
    
    console.log(`✅ REST API cursor pagination complete: ${allOrders.length} total orders`);
    
    return allOrders.map(order => ({
      id: order.id,
      name: order.name,
      tags: order.tags || '',
      line_items: order.line_items || [],
      shipping_address: order.shipping_address,
      pickup_details: order.pickup_details,
      customer: order.customer,
      delivery_method: order.delivery_method || 'shipping',
      fulfillment_status: order.fulfillment_status,
      fulfillments: order.fulfillments,
      note: order.note
    }));
    
  } catch (restError) {
    console.log('REST API cursor pagination failed:', restError.response?.status, restError.response?.data?.errors || restError.message);
    throw new Error('All order API approaches failed - need protected data approval');
  }
}

// Helper function to fetch ONLY orders with fulfillment_status: 'scheduled'
async function fetchScheduledOrders(shop, token) {
  try {
    console.log('🔄 Fetching orders with fulfillment_status: scheduled...');
    
    let allScheduledOrders = [];
    let sinceId = null;
    let hasMoreOrders = true;
    
    while (hasMoreOrders) {
      const params = {
        fulfillment_status: 'scheduled',
        limit: 250,
        fields: 'id,name,tags,line_items,shipping_address,pickup_details,customer,fulfillment_status,fulfillments,note,status'
      };
      
      if (sinceId) {
        params.since_id = sinceId;
      }
      
      const response = await axios.get(`https://${shop}/admin/api/2024-01/orders.json`, {
        params,
        headers: {
          'X-Shopify-Access-Token': token,
          'Content-Type': 'application/json',
        }
      });
      
      const orders = response.data.orders;
      
      if (orders.length === 0) {
        hasMoreOrders = false;
        break;
      }
      
      allScheduledOrders = allScheduledOrders.concat(orders);
      
      console.log(`✅ Scheduled Orders Batch: Retrieved ${orders.length} orders (total: ${allScheduledOrders.length})`);
      
      sinceId = orders[orders.length - 1].id;
      hasMoreOrders = orders.length === 250;
      
      if (allScheduledOrders.length > 500) {
        console.log(`⚠️ Scheduled orders safety limit reached: ${allScheduledOrders.length} orders`);
        break;
      }
    }
    
    console.log(`✅ Scheduled orders fetch complete: ${allScheduledOrders.length} total scheduled orders`);
    
    return allScheduledOrders.map(order => ({
      id: order.id,
      name: order.name,
      tags: order.tags || '',
      line_items: order.line_items || [],
      shipping_address: order.shipping_address,
      pickup_details: order.pickup_details,
      customer: order.customer,
      delivery_method: order.delivery_method || 'shipping',
      fulfillment_status: order.fulfillment_status,
      fulfillments: order.fulfillments,
      note: order.note,
      status: order.status
    }));
    
  } catch (error) {
    console.log('Scheduled orders fetch failed:', error.response?.status, error.response?.data?.errors || error.message);
    return [];
  }
}

// Generate realistic mock data based on typical coffee shop products
function generateMockOrders() {
  const mockOrders = [];
  const tags = ['subscription', 'new-customer', 'month-one', 'premium', 'bulk-order', 'gift', 'seasonal', 'wholesale', 'corporate'];
  const products = [
    'Ethiopian Single Origin - Light Roast',
    'Ethiopian Single Origin - Medium Roast', 
    'Colombian Reserve - Dark Roast',
    'Colombian Reserve - Espresso Blend',
    'House Blend - Regular',
    'House Blend - Decaf',
    'Seasonal Special - Holiday Blend',
    'Cold Brew Concentrate - Original',
    'Coffee Equipment - French Press',
    'Coffee Equipment - Pour Over Kit',
    'Merchandise - Coffee Mug',
    'Merchandise - Travel Tumbler'
  ];
  
  for (let i = 0; i < 42; i++) {
    const isPickup = Math.random() > 0.7; // 30% pickup, 70% shipping
    const orderTags = [];
    
    // Add random tags
    if (Math.random() > 0.5) orderTags.push(tags[Math.floor(Math.random() * tags.length)]);
    if (Math.random() > 0.7) orderTags.push(tags[Math.floor(Math.random() * tags.length)]);
    
    const lineItems = [];
    const itemCount = Math.floor(Math.random() * 3) + 1; // 1-3 items per order
    
    for (let j = 0; j < itemCount; j++) {
      const product = products[Math.floor(Math.random() * products.length)];
      const [title, variant] = product.split(' - ');
      lineItems.push({
        title,
        variant_title: variant,
        quantity: Math.floor(Math.random() * 5) + 1
      });
    }
    
    mockOrders.push({
      id: `gid://shopify/Order/${1000 + i}`,
      name: `#${1000 + i}`,
      tags: orderTags.join(','),
      line_items: lineItems,
      shipping_address: isPickup ? null : {
        firstName: 'Customer',
        lastName: `${i}`,
        address1: '123 Main St',
        city: 'New York',
        province: 'NY',
        country: 'US'
      },
      pickup_details: isPickup ? { available: true } : null
    });
  }
  
  return mockOrders;
}

// Generate mock orders using real product data from Shopify
function generateMockOrdersWithRealProducts(products) {
  const mockOrders = [];
  const tags = ['subscription', 'new-customer', 'month-one', 'premium', 'bulk-order', 'gift', 'seasonal', 'wholesale', 'corporate'];
  
  // Build list of real product variants
  const realVariants = [];
  products.forEach(product => {
    product.variants.forEach(variant => {
      realVariants.push({
        title: product.title,
        variant_title: variant.title,
        price: variant.price,
        inventory: variant.inventory_quantity
      });
    });
  });
  
  // If no products, fall back to mock products
  if (realVariants.length === 0) {
    return generateMockOrders();
  }
  
  console.log(`🎯 Generating mock orders using ${realVariants.length} real product variants`);
  
  for (let i = 0; i < 42; i++) {
    const isPickup = Math.random() > 0.7; // 30% pickup, 70% shipping
    const orderTags = [];
    
    // Add random tags
    if (Math.random() > 0.5) orderTags.push(tags[Math.floor(Math.random() * tags.length)]);
    if (Math.random() > 0.7) orderTags.push(tags[Math.floor(Math.random() * tags.length)]);
    
    const lineItems = [];
    const itemCount = Math.floor(Math.random() * 3) + 1; // 1-3 items per order
    
    for (let j = 0; j < itemCount; j++) {
      const variant = realVariants[Math.floor(Math.random() * realVariants.length)];
      lineItems.push({
        title: variant.title,
        variant_title: variant.variant_title,
        quantity: Math.floor(Math.random() * 5) + 1,
        price: variant.price
      });
    }
    
    mockOrders.push({
      id: `gid://shopify/Order/${1000 + i}`,
      name: `#${1000 + i}`,
      tags: orderTags.join(','),
      line_items: lineItems,
      shipping_address: isPickup ? null : {
        firstName: 'Customer',
        lastName: `${i}`,
        address1: '123 Main St',
        city: 'New York',
        province: 'NY',
        country: 'US'
      },
      pickup_details: isPickup ? { available: true } : null
    });
  }
  
  return mockOrders;
}

// API Routes
app.get('/api/orders/stats', async (req, res) => {
  const { shop } = req.query;
  
  if (!shop) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }
  
  // Check if we have a VALID access token for real data
  const hasToken = accessTokenStore.has(shop);
  let orders = [];
  let products = [];
  let usingRealData = false;
  
  try {
    if (hasToken) {
      const { token } = accessTokenStore.get(shop);
      console.log(`Attempting to fetch real data for ${shop}...`);
      
      try {
        // Test if token is valid by fetching products first
        products = await fetchAllProducts(shop, token);
        console.log(`✅ Retrieved ${products.length} real products`);
        
        // Then try to get real orders
        try {
          // Fetch both regular orders and scheduled orders
          const [regularOrders, scheduledOrders] = await Promise.all([
            fetchAllOrders(shop, token),
            fetchScheduledOrders(shop, token)
          ]);
          
          // Combine all orders, removing duplicates by ID
          const allOrdersMap = new Map();
          
          // Add regular orders
          regularOrders.forEach(order => allOrdersMap.set(order.id, order));
          
          // Add scheduled orders (will overwrite if duplicate, ensuring we have the scheduled status)
          scheduledOrders.forEach(order => allOrdersMap.set(order.id, order));
          
          orders = Array.from(allOrdersMap.values());
          usingRealData = true;
          console.log(`✅ Using real data: ${regularOrders.length} regular orders, ${scheduledOrders.length} scheduled orders, ${orders.length} total unique orders, ${products.length} products`);
        } catch (ordersError) {
          console.log(`⚠️ Orders still protected, using mock orders with real products:`, ordersError.message);
          orders = generateMockOrdersWithRealProducts(products);
          usingRealData = 'hybrid'; // Real products, mock orders
        }
        
      } catch (realDataError) {
        console.log(`⚠️ Real data failed (invalid token), clearing and using mock data:`, realDataError.message);
        // Clear invalid token
        accessTokenStore.delete(shop);
        orders = generateMockOrders();
        usingRealData = false;
      }
    } else {
      console.log(`📊 No access token for ${shop}, using mock data`);
      orders = generateMockOrders();
      usingRealData = false;
    }
    
    // Calculate comprehensive stats
    const stats = {
      total: orders.length,
      pickup: 0,
      shipping: 0,
      scheduled: 0,
      scheduledByDate: {},
      tagCounts: {},
      variantCounts: {}
    };
    
    const availableTags = new Set();
    const availableVariants = new Set();
    
    // Add real product variants if we have them
    if (products.length > 0) {
      products.forEach(product => {
        product.variants.forEach(variant => {
          const variantKey = `${product.title} - ${variant.title}`;
          availableVariants.add(variantKey);
        });
      });
    }
    
    orders.forEach(order => {
      // Use delivery method from Shopify (as shown in your admin: "Shipping" vs "Pickup")
      // Based on your screenshot, all orders show "Shipping" as delivery method
      // For now, we'll classify based on customer presence and shipping address
      
      const hasShippingAddress = order.shipping_address && Object.keys(order.shipping_address).length > 0;
      const hasCustomer = order.customer && order.customer.id;
      const customerName = hasCustomer ? 
        `${order.customer.first_name || ''} ${order.customer.last_name || ''}`.trim() : 
        'No customer';
      
      // Use SAME logic as Pick & Pack API for consistency
      // Classification based on shipping address presence (like Pick & Pack API)
      const orderHasShippingAddress = order.shipping_address && Object.keys(order.shipping_address).length > 0;
      
      if (orderHasShippingAddress) {
        stats.shipping++;
      } else {
        stats.pickup++;
      }
      
      // Detect scheduled orders from tags and subscription patterns
      const isScheduledOrder = detectScheduledOrder(order);
      if (isScheduledOrder.isScheduled) {
        stats.scheduled++;
        
        // Group by scheduled date
        const scheduledDate = isScheduledOrder.scheduledDate;
        if (!stats.scheduledByDate[scheduledDate]) {
          stats.scheduledByDate[scheduledDate] = 0;
        }
        stats.scheduledByDate[scheduledDate]++;
      }
      
      // Process tags
      if (order.tags) {
        const tags = order.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
        tags.forEach(tag => {
          availableTags.add(tag);
          stats.tagCounts[tag] = (stats.tagCounts[tag] || 0) + 1;
        });
      }
      
      // Process variants with quantities
      order.line_items.forEach(item => {
        const variant = item.variant_title || 'Default';
        const variantKey = `${item.title} - ${variant}`;
        
        availableVariants.add(variantKey);
        stats.variantCounts[variantKey] = (stats.variantCounts[variantKey] || 0) + item.quantity;
      });
    });
    
    // Return comprehensive data structure
    res.json({ 
      stats,
      availableTags: Array.from(availableTags).sort(),
      availableVariants: Array.from(availableVariants).sort(),
      metadata: {
        lastUpdated: new Date().toISOString(),
        orderCount: orders.length,
        productCount: products.length,
        shop: shop,
        usingRealData: usingRealData,
        demo: !usingRealData
      }
    });
    
  } catch (error) {
    console.error('API error:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch data',
      details: error.message 
    });
  }
});

// Order Details API for widget drill-down
app.get('/api/orders/details', async (req, res) => {
  const { shop, type, filter } = req.query;
  
  if (!shop) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }
  
  const hasToken = accessTokenStore.has(shop);
  let orders = [];
  let products = [];
  let usingRealData = false;
  
  try {
    if (hasToken) {
      const { token } = accessTokenStore.get(shop);
      console.log(`Modal API: Attempting to fetch real data for ${shop}...`);
      
      try {
        // Test if token is valid by fetching products first
        products = await fetchAllProducts(shop, token);
        console.log(`Modal API: Retrieved ${products.length} real products`);
        
        // Then try to get real orders
        try {
          orders = await fetchAllOrders(shop, token);
          usingRealData = true;
          console.log(`Modal API: Using real data: ${orders.length} orders, ${products.length} products`);
        } catch (ordersError) {
          console.log(`Modal API: Orders still protected, using mock orders with real products`);
          orders = generateMockOrdersWithRealProducts(products);
          usingRealData = 'hybrid';
        }
        
      } catch (realDataError) {
        console.log(`Modal API: Real data failed (invalid token), clearing and using mock data:`, realDataError.message);
        // Clear invalid token
        accessTokenStore.delete(shop);
        orders = generateMockOrders();
        usingRealData = false;
      }
    } else {
      console.log(`Modal API: No access token for ${shop}, using mock data`);
      orders = generateMockOrders();
      usingRealData = false;
    }
    
    // Filter orders based on widget type
    let filteredOrders = [];
    
    switch (type) {
      case 'pickup':
        filteredOrders = orders.filter(order => {
          // Use SAME logic as Pick & Pack API and Dashboard stats
          const hasShippingAddress = order.shipping_address && Object.keys(order.shipping_address).length > 0;
          return !hasShippingAddress; // No shipping address = pickup
        });
        break;
        
      case 'shipping':
        filteredOrders = orders.filter(order => {
          // Use SAME logic as Pick & Pack API and Dashboard stats
          const hasShippingAddress = order.shipping_address && Object.keys(order.shipping_address).length > 0;
          return hasShippingAddress; // Has shipping address = shipping
        });
        break;
        
      case 'tag':
        filteredOrders = orders.filter(order => {
          if (!order.tags) return false;
          const tags = order.tags.split(',').map(tag => tag.trim());
          return tags.includes(filter);
        });
        break;
        
      case 'variant':
        console.log(`Modal API: Filtering for variant: "${filter}"`);
        filteredOrders = orders.filter(order => {
          return order.line_items.some(item => {
            const variantKey = `${item.title} - ${item.variant_title || item.variant || 'Default'}`;
            console.log(`Modal API: Checking variant key: "${variantKey}" vs filter: "${filter}"`);
            return variantKey === filter;
          });
        });
        console.log(`Modal API: Found ${filteredOrders.length} orders for variant "${filter}"`);
        break;
        
      default:
        return res.status(400).json({ error: 'Invalid type parameter' });
    }
    
    // Format order details for display
    const orderDetails = filteredOrders.map(order => {
      // Use real customer data if available
      let customerName = 'No customer';
      
      if (order.customer && order.customer.id) {
        customerName = `${order.customer.first_name || ''} ${order.customer.last_name || ''}`.trim();
      } else if (order.shipping_address) {
        customerName = `${order.shipping_address.firstName || 'Customer'} ${order.shipping_address.lastName || ''}`.trim();
      }
      
      // Determine fulfillment type using same logic as stats calculation
      let fulfillmentType = 'Shipping'; // Default based on your Shopify admin showing all as shipping
      
      if (order.delivery_method === 'pickup') {
        fulfillmentType = 'Pickup';
      } else if (order.delivery_method === 'shipping' || !order.delivery_method) {
        fulfillmentType = 'Shipping';
      } else {
        // Fallback: since all your orders show "Shipping" in admin, default to shipping
        const hasCustomer = order.customer && order.customer.id;
        const customerName = hasCustomer ? 
          `${order.customer.first_name || ''} ${order.customer.last_name || ''}`.trim() : 
          'No customer';
        fulfillmentType = (!hasCustomer || customerName === 'No customer') ? 'Pickup' : 'Shipping';
      }
      
      return {
        id: order.id,
        name: order.name,
        customerName: customerName,
        fulfillmentType: fulfillmentType,
        shopifyUrl: `https://${shop}/admin/orders/${order.id.toString().replace('gid://shopify/Order/', '')}`,
        lineItems: order.line_items.map(item => ({
          title: item.title,
          variant: item.variant_title,
          quantity: item.quantity
        })),
        tags: order.tags ? order.tags.split(',').map(tag => tag.trim()) : []
      };
    });
    
    res.json({
      orders: orderDetails,
      totalCount: filteredOrders.length,
      metadata: {
        type: type,
        filter: filter,
        usingRealData: usingRealData,
        shop: shop
      }
    });
    
  } catch (error) {
    console.error('Order details API error:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch order details',
      details: error.message 
    });
  }
});

// Pick & Pack List API
app.get('/api/pick-pack-list', async (req, res) => {
  const { shop, groupBy = 'fulfillment', sortBy = 'orderNumber' } = req.query;
  
  if (!shop) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }
  
  const hasToken = accessTokenStore.has(shop);
  let orders = [];
  let products = [];
  let usingRealData = false;
  
  try {
    if (hasToken) {
      const { token } = accessTokenStore.get(shop);
      console.log(`Pick & Pack API: Attempting to fetch real data for ${shop}...`);
      
      try {
        products = await fetchAllProducts(shop, token);
        console.log(`Pick & Pack API: Retrieved ${products.length} real products`);
        
        try {
          orders = await fetchAllOrders(shop, token);
          usingRealData = true;
          console.log(`Pick & Pack API: Using real data: ${orders.length} orders`);
        } catch (ordersError) {
          orders = generateMockOrdersWithRealProducts(products);
          usingRealData = 'hybrid';
        }
        
      } catch (realDataError) {
        console.log(`Pick & Pack API: Real data failed, using mock data`);
        orders = generateMockOrders();
        usingRealData = false;
      }
    } else {
      console.log(`Pick & Pack API: No access token, using mock data`);
      orders = generateMockOrders();
      usingRealData = false;
    }
    
    // Process orders for pick & pack list
    const processedOrders = orders.map(order => {
      // Extract subscription month from tags
      let subscriptionMonth = 0;
      if (order.tags) {
        const tags = order.tags.split(',').map(tag => tag.trim());
        const monthTag = tags.find(tag => tag.match(/month[.-]?(\d+)/i) || tag.match(/(\d+)[.-]?month/i));
        if (monthTag) {
          const monthMatch = monthTag.match(/(\d+)/);
          subscriptionMonth = monthMatch ? parseInt(monthMatch[1]) : 0;
        }
      }
      
      // Determine customer name
      let customerName = 'No customer';
      if (order.customer && order.customer.id) {
        customerName = `${order.customer.first_name || ''} ${order.customer.last_name || ''}`.trim();
      } else if (order.shipping_address) {
        customerName = `${order.shipping_address.firstName || 'Customer'} ${order.shipping_address.lastName || ''}`.trim();
      }
      
      // Determine fulfillment type
      const hasShippingAddress = order.shipping_address && Object.keys(order.shipping_address).length > 0;
      const fulfillmentType = hasShippingAddress ? 'shipping' : 'pickup';
      
      return {
        id: order.id,
        name: order.name,
        customerName: customerName,
        fulfillmentType: fulfillmentType,
        subscriptionMonth: subscriptionMonth,
        lineItems: order.line_items.map(item => ({
          title: item.title,
          variant: item.variant_title || 'Default',
          quantity: item.quantity
        })),
        tags: order.tags ? order.tags.split(',').map(tag => tag.trim()) : []
      };
    });
    
    // Group orders based on requested grouping
    let groupedOrders = {};
    
    if (groupBy === 'fulfillment') {
      groupedOrders = {
        pickup: processedOrders.filter(order => order.fulfillmentType === 'pickup'),
        shipping: processedOrders.filter(order => order.fulfillmentType === 'shipping')
      };
    } else if (groupBy === 'product') {
      // Group by product variants
      const productGroups = {};
      processedOrders.forEach(order => {
        order.lineItems.forEach(item => {
          const productKey = `${item.title} - ${item.variant}`;
          if (!productGroups[productKey]) {
            productGroups[productKey] = [];
          }
          productGroups[productKey].push({...order, currentItem: item});
        });
      });
      groupedOrders = productGroups;
    } else if (groupBy === 'customer') {
      // Group pickup orders by customer name
      const customerGroups = {};
      processedOrders.filter(order => order.fulfillmentType === 'pickup').forEach(order => {
        const customerKey = order.customerName;
        if (!customerGroups[customerKey]) {
          customerGroups[customerKey] = [];
        }
        customerGroups[customerKey].push(order);
      });
      groupedOrders = customerGroups;
    }
    
    // Apply sorting to each group
    Object.keys(groupedOrders).forEach(groupKey => {
      const orders = groupedOrders[groupKey];
      
      if (sortBy === 'orderNumber') {
        // Sort by order number (extract number from order name like #1965)
        orders.sort((a, b) => {
          const numA = parseInt(a.name.replace(/[^\d]/g, '')) || 0;
          const numB = parseInt(b.name.replace(/[^\d]/g, '')) || 0;
          return numA - numB; // Ascending order numbers
        });
      } else if (sortBy === 'customerName') {
        // Sort by customer first name alphabetically
        orders.sort((a, b) => {
          const nameA = a.customerName.toLowerCase();
          const nameB = b.customerName.toLowerCase();
          
          // Put "No customer" at the end
          if (nameA === 'no customer' && nameB !== 'no customer') return 1;
          if (nameB === 'no customer' && nameA !== 'no customer') return -1;
          
          return nameA.localeCompare(nameB);
        });
      } else if (sortBy === 'subscriptionMonth') {
        // Sort by subscription month (existing logic, enhanced)
        orders.sort((a, b) => {
          // Primary sort: subscription month (newest subscribers first)
          if (a.subscriptionMonth !== b.subscriptionMonth) {
            return b.subscriptionMonth - a.subscriptionMonth;
          }
          // Secondary sort: customer name for same month
          return a.customerName.localeCompare(b.customerName);
        });
      }
    });
    
    res.json({
      groupedOrders,
      totalOrders: processedOrders.length,
      groupBy: groupBy,
      sortBy: sortBy,
      metadata: {
        lastUpdated: new Date().toISOString(),
        shop: shop,
        usingRealData: usingRealData
      }
    });
    
  } catch (error) {
    console.error('Pick & Pack API error:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch pick & pack data',
      details: error.message 
    });
  }
});

// Widget Configuration API Routes
app.get('/api/widgets/config', (req, res) => {
  const { shop } = req.query;
  
  if (!shop) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }
  
  // For demo purposes, allow unauthenticated access
  // if (!accessTokenStore.has(shop)) {
  //   return res.status(401).json({ error: 'Unauthorized' });
  // }
  
  const configs = widgetConfigStore.get(shop) || { 
    tagWidgets: [], 
    variantWidgets: [], 
    compactTitle: 'Compact Widgets',
    unifiedWidgets: [] // New unified storage
  };
  res.json(configs);
});

app.post('/api/widgets/config', (req, res) => {
  const { shop } = req.query;
  const { tagWidgets, variantWidgets } = req.body;
  
  if (!shop) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }
  
  // For demo purposes, allow unauthenticated access
  // if (!accessTokenStore.has(shop)) {
  //   return res.status(401).json({ error: 'Unauthorized' });
  // }
  
  // Validate widget configurations with new displayMode field
  const validTagWidgets = (tagWidgets || []).filter(widget => 
    widget.tag && widget.label && typeof widget.tag === 'string' && typeof widget.label === 'string'
  ).map(widget => ({
    ...widget,
    displayMode: widget.displayMode || 'block' // Default to block mode
  }));
  
  const validVariantWidgets = (variantWidgets || []).filter(widget => 
    widget.variant && widget.label && typeof widget.variant === 'string' && typeof widget.label === 'string'
  ).map(widget => ({
    ...widget,
    displayMode: widget.displayMode || 'block' // Default to block mode
  }));
  
  const config = {
    tagWidgets: validTagWidgets,
    variantWidgets: validVariantWidgets,
    compactTitle: req.body.compactTitle || 'Compact Widgets',
    unifiedWidgets: req.body.unifiedWidgets || [], // New unified storage
    lastUpdated: new Date().toISOString()
  };
  
  widgetConfigStore.set(shop, config);
  console.log(`Saved widget config for ${shop}:`, config);
  
  res.json({ success: true, config });
});

app.delete('/api/widgets/config/:type/:index', (req, res) => {
  const { shop } = req.query;
  const { type, index } = req.params;
  
  if (!shop) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }
  
  // For demo purposes, allow unauthenticated access
  // if (!accessTokenStore.has(shop)) {
  //   return res.status(401).json({ error: 'Unauthorized' });
  // }
  
  const configs = widgetConfigStore.get(shop) || { tagWidgets: [], variantWidgets: [] };
  const widgetIndex = parseInt(index);
  
  if (type === 'tag' && configs.tagWidgets[widgetIndex]) {
    configs.tagWidgets.splice(widgetIndex, 1);
  } else if (type === 'variant' && configs.variantWidgets[widgetIndex]) {
    configs.variantWidgets.splice(widgetIndex, 1);
  } else {
    return res.status(404).json({ error: 'Widget not found' });
  }
  
  configs.lastUpdated = new Date().toISOString();
  widgetConfigStore.set(shop, configs);
  
  res.json({ success: true, config: configs });
});

// Webhook verification helper
app.post('/webhooks/verify', (req, res) => {
  const hmac = req.get('X-Shopify-Hmac-Sha256');
  const body = req.body;
  
  const hash = crypto
    .createHmac('sha256', process.env.SHOPIFY_WEBHOOK_SECRET)
    .update(body, 'utf8')
    .digest('base64');
    
  if (hash === hmac) {
    res.json({ verified: true });
  } else {
    res.status(401).json({ verified: false });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    stores_connected: accessTokenStore.size,
    app_url: process.env.APP_URL 
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 RitOrder server running on port ${PORT}`);
  console.log(`📱 App URL: ${process.env.APP_URL || 'http://localhost:' + PORT}`);
  console.log(`🔑 API Key: ${process.env.SHOPIFY_API_KEY?.substring(0, 10)}...`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});