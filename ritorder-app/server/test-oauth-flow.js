const puppeteer = require('puppeteer');
const axios = require('axios');

async function testOAuthAndRealData() {
  const browser = await puppeteer.launch({ 
    headless: false,
    devtools: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  // Enable console logging
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));
  
  try {
    console.log('🧪 Testing OAuth flow and real data...');
    
    // Step 1: Start OAuth flow
    console.log('\n1️⃣ Starting OAuth flow...');
    await page.goto('https://preponderantly-cornucopiate-avis.ngrok-free.dev/?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    // Wait for either OAuth redirect or dashboard
    try {
      // Check if we're redirected to Shopify for OAuth
      await page.waitForFunction(() => {
        return window.location.href.includes('admin.shopify.com') || 
               window.location.href.includes('/dashboard') ||
               document.querySelector('#content') !== null;
      }, { timeout: 10000 });
      
      console.log('Current URL:', page.url());
      
      if (page.url().includes('admin.shopify.com')) {
        console.log('🔐 OAuth flow initiated - you need to authorize the app manually');
        console.log('⏳ Waiting for OAuth completion...');
        
        // Wait for redirect back to our dashboard
        await page.waitForFunction(() => {
          return !window.location.href.includes('admin.shopify.com');
        }, { timeout: 60000 });
      }
      
      // Step 2: Check if we reached the dashboard
      console.log('\n2️⃣ Checking dashboard access...');
      
      if (!page.url().includes('/dashboard')) {
        await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
          waitUntil: 'networkidle2'
        });
      }
      
      await page.waitForSelector('#content', { timeout: 10000 });
      
      // Step 3: Test real data API
      console.log('\n3️⃣ Testing real data API...');
      
      const response = await axios.get('http://localhost:3001/api/orders/stats?shop=ritual-store-2.myshopify.com');
      const data = response.data;
      
      console.log('✅ API Results:');
      console.log('- Using real data:', data.metadata.usingRealData);
      console.log('- Order count:', data.metadata.orderCount);
      console.log('- Product count:', data.metadata.productCount || 0);
      console.log('- Shop:', data.metadata.shop);
      
      // Step 4: Test dashboard display
      console.log('\n4️⃣ Testing dashboard display...');
      
      // Check data indicator
      const indicator = await page.$('#data-indicator');
      if (indicator) {
        const indicatorText = await page.evaluate(el => el.textContent, indicator);
        console.log('📊 Dashboard indicator:', indicatorText);
      }
      
      // Check stats cards
      const statsCards = await page.$$('.stat-card:not(.custom-widget)');
      console.log('📈 Stats cards found:', statsCards.length);
      
      for (let i = 0; i < Math.min(3, statsCards.length); i++) {
        const title = await page.evaluate(el => el.querySelector('h3')?.textContent, statsCards[i]);
        const value = await page.evaluate(el => el.querySelector('.stat-value')?.textContent, statsCards[i]);
        console.log(`   ${title}: ${value}`);
      }
      
      return {
        success: true,
        usingRealData: data.metadata.usingRealData,
        orderCount: data.metadata.orderCount,
        productCount: data.metadata.productCount || 0
      };
      
    } catch (timeoutError) {
      console.log('⚠️ OAuth timeout or manual intervention needed');
      return {
        success: false,
        error: 'OAuth flow requires manual completion'
      };
    }
    
  } catch (error) {
    console.error('🔥 Test failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  } finally {
    await browser.close();
  }
}

// Run the OAuth test
testOAuthAndRealData().then(result => {
  console.log('\n🎯 OAuth Test Results:');
  console.log('Success:', result.success);
  
  if (result.success) {
    console.log('Using real data:', result.usingRealData);
    console.log('Orders:', result.orderCount);
    console.log('Products:', result.productCount);
    
    if (result.usingRealData) {
      console.log('🎉 Real data integration working!');
    } else {
      console.log('📊 Still using demo data - may need additional permissions');
    }
  } else {
    console.log('Error:', result.error);
  }
  
  process.exit(result.success ? 0 : 1);
});