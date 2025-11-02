const puppeteer = require('puppeteer');

async function testDashboard() {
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
    console.log('🧪 Testing dashboard...');
    
    // Navigate to localhost dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    // Wait for content to load
    await page.waitForSelector('#content', { timeout: 10000 });
    
    // Check for error messages
    const errorElement = await page.$('.error');
    if (errorElement) {
      const errorText = await page.evaluate(el => el.textContent, errorElement);
      console.log('❌ Found error:', errorText);
      return false;
    }
    
    // Check for loading state
    const loadingElement = await page.$('.loading');
    if (loadingElement) {
      console.log('⏳ Still loading...');
      return false;
    }
    
    // Check for stats cards
    const statsCards = await page.$$('.stat-card');
    if (statsCards.length >= 3) {
      console.log('✅ Found', statsCards.length, 'stat cards');
      
      // Get values from cards
      for (let i = 0; i < Math.min(3, statsCards.length); i++) {
        const title = await page.evaluate(el => el.querySelector('h3')?.textContent, statsCards[i]);
        const value = await page.evaluate(el => el.querySelector('.stat-value')?.textContent, statsCards[i]);
        console.log(`📊 ${title}: ${value}`);
      }
      
      return true;
    } else {
      console.log('❌ Expected at least 3 stat cards, found', statsCards.length);
      return false;
    }
    
  } catch (error) {
    console.error('🔥 Test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testDashboard().then(success => {
  console.log(success ? '✅ Test passed!' : '❌ Test failed!');
  process.exit(success ? 0 : 1);
});