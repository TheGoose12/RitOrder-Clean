const puppeteer = require('puppeteer');
const axios = require('axios');

async function testOAuthFlow() {
  console.log('🧪 Testing OAuth flow after clearing tokens...');
  
  // First check current server state
  try {
    const response = await axios.get('http://localhost:3001/api/orders/stats?shop=ritual-store-2.myshopify.com');
    console.log('Current API state:');
    console.log('- Using real data:', response.data.metadata.usingRealData);
    console.log('- Order count:', response.data.metadata.orderCount);
  } catch (error) {
    console.log('API Error:', error.response?.status, error.message);
  }
  
  const browser = await puppeteer.launch({ 
    headless: false,
    devtools: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  try {
    console.log('\n🔄 Testing OAuth URL...');
    
    // Navigate to OAuth URL
    await page.goto('https://preponderantly-cornucopiate-avis.ngrok-free.dev/?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 15000
    });
    
    const currentUrl = page.url();
    console.log('Current URL after navigation:', currentUrl);
    
    if (currentUrl.includes('admin.shopify.com')) {
      console.log('✅ SUCCESS: Redirected to Shopify OAuth!');
      console.log('🔐 OAuth flow is working - user needs to authorize');
      return { success: true, needsAuth: true };
    } else if (currentUrl.includes('/dashboard')) {
      console.log('❌ ISSUE: Went directly to dashboard without OAuth');
      
      // Check if demo mode is showing
      const demoIndicator = await page.$('#data-indicator');
      if (demoIndicator) {
        const indicatorText = await page.evaluate(el => el.textContent, demoIndicator);
        console.log('Dashboard indicator:', indicatorText);
      }
      
      return { success: false, issue: 'Skipped OAuth, showing demo data' };
    } else {
      console.log('❌ UNEXPECTED: Unknown redirect target');
      console.log('Page content preview:', await page.evaluate(() => document.body.textContent.substring(0, 200)));
      return { success: false, issue: 'Unexpected redirect' };
    }
    
  } catch (error) {
    console.error('🔥 OAuth test failed:', error.message);
    return { success: false, error: error.message };
  } finally {
    await browser.close();
  }
}

testOAuthFlow().then(result => {
  console.log('\n🎯 OAuth Test Results:');
  console.log('Success:', result.success);
  
  if (result.success && result.needsAuth) {
    console.log('✅ OAuth flow working - ready for user authorization');
  } else {
    console.log('❌ OAuth issue:', result.issue || result.error);
    console.log('🔧 Need to fix OAuth logic');
  }
  
  process.exit(result.success ? 0 : 1);
});