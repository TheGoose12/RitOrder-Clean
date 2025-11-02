const puppeteer = require('puppeteer');
const axios = require('axios');

async function testOrdersAPI() {
  console.log('🧪 Testing orders API with updated scopes...');
  
  // Step 1: Check current state
  console.log('\n1️⃣ Testing current API state...');
  try {
    const response = await axios.get('http://localhost:3001/api/orders/stats?shop=ritual-store-2.myshopify.com');
    const data = response.data;
    
    console.log('Current state:');
    console.log('- Using real data:', data.metadata.usingRealData);
    console.log('- Product count:', data.metadata.productCount || 0);
    console.log('- Order count:', data.metadata.orderCount);
    
    if (data.metadata.usingRealData === true) {
      console.log('✅ Already have real order data!');
      return { success: true, hasRealOrders: true };
    }
    
    if (data.metadata.productCount > 0) {
      console.log('✅ Have real products, need to get orders working');
    } else {
      console.log('❌ Need to authenticate first');
      return { success: false, needsAuth: true };
    }
    
  } catch (error) {
    console.log('❌ API test failed:', error.message);
    return { success: false, error: error.message };
  }
  
  // Step 2: Test OAuth flow
  console.log('\n2️⃣ Testing OAuth flow with updated scopes...');
  
  const browser = await puppeteer.launch({ 
    headless: false,
    devtools: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  try {
    // Navigate to OAuth URL
    await page.goto('https://preponderantly-cornucopiate-avis.ngrok-free.dev/?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    console.log('OAuth URL loaded, current URL:', page.url());
    
    // Wait for either dashboard or Shopify auth
    await page.waitForFunction(() => {
      return window.location.href.includes('/dashboard') || 
             window.location.href.includes('admin.shopify.com') ||
             document.querySelector('#content') !== null;
    }, { timeout: 15000 });
    
    if (page.url().includes('admin.shopify.com')) {
      console.log('🔐 Redirected to Shopify for authorization');
      console.log('⚠️  Manual intervention required - authorize the app');
      
      // Wait for return to dashboard
      console.log('⏳ Waiting up to 60 seconds for authorization...');
      await page.waitForFunction(() => {
        return !window.location.href.includes('admin.shopify.com');
      }, { timeout: 60000 });
    }
    
    console.log('✅ OAuth completed, testing API...');
    
  } catch (authError) {
    console.log('⚠️ OAuth timeout or requires manual completion');
    console.log('Current URL:', page.url());
  } finally {
    await browser.close();
  }
  
  // Step 3: Test API after OAuth
  console.log('\n3️⃣ Testing API after OAuth...');
  
  try {
    const response = await axios.get('http://localhost:3001/api/orders/stats?shop=ritual-store-2.myshopify.com');
    const data = response.data;
    
    console.log('Post-OAuth API results:');
    console.log('- Using real data:', data.metadata.usingRealData);
    console.log('- Product count:', data.metadata.productCount || 0);
    console.log('- Order count:', data.metadata.orderCount);
    
    if (data.metadata.usingRealData === true) {
      console.log('🎉 SUCCESS! Real order data is working!');
      return { success: true, hasRealOrders: true };
    } else if (data.metadata.usingRealData === 'hybrid') {
      console.log('🔄 Hybrid mode: Real products, still need order approval');
      return { success: true, hasRealOrders: false, hasRealProducts: true };
    } else {
      console.log('📊 Still in demo mode');
      return { success: true, hasRealOrders: false, hasRealProducts: false };
    }
    
  } catch (error) {
    console.log('❌ Post-OAuth API test failed:', error.message);
    return { success: false, error: error.message };
  }
}

// Run the comprehensive test
testOrdersAPI().then(result => {
  console.log('\n🎯 Final Results:');
  console.log('Success:', result.success);
  
  if (result.hasRealOrders) {
    console.log('🎉 ORDERS API WORKING! Real order data available!');
  } else if (result.hasRealProducts) {
    console.log('🔄 Products working, orders still need approval');
    console.log('📋 Next: Submit protected customer data request');
  } else if (result.needsAuth) {
    console.log('🔐 Complete OAuth flow first');
  } else {
    console.log('❌ Still blocked:', result.error || 'Unknown issue');
  }
  
  process.exit(result.success ? 0 : 1);
});