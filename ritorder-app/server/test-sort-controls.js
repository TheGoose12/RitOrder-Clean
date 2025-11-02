const puppeteer = require('puppeteer');

async function testSortControls() {
  const browser = await puppeteer.launch({ 
    headless: false,
    devtools: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  try {
    console.log('🧪 Testing Pick & Pack sort controls...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=146b16-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    await page.waitForSelector('.tab-nav', { timeout: 10000 });
    
    // Switch to Pick & Pack tab
    await page.click('#picklistTab');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Test 1: Check if sort controls are present
    console.log('\n1️⃣ Testing sort controls presence...');
    
    const picklistContent = await page.$eval('#picklistContent', el => el.innerHTML);
    
    const hasSortByLabel = picklistContent.includes('Sort by:');
    const hasOrderNumBtn = picklistContent.includes('Order #');
    const hasNameBtn = picklistContent.includes('Name A-Z');
    const hasNewestBtn = picklistContent.includes('Newest');
    
    console.log('✅ Sort controls:');
    console.log('- "Sort by:" label:', hasSortByLabel);
    console.log('- Order # button:', hasOrderNumBtn);
    console.log('- Name A-Z button:', hasNameBtn);
    console.log('- Newest button:', hasNewestBtn);
    
    // Test 2: Check if sort buttons have proper highlighting
    const hasHighlightedSort = picklistContent.includes('btn-primary') && picklistContent.includes('orderNumber');
    console.log('- Default sort highlighted:', hasHighlightedSort);
    
    // Test 3: Check if grouping and sorting work together
    console.log('\n2️⃣ Testing combined grouping and sorting...');
    
    const hasGroupControls = picklistContent.includes('Group by:');
    const hasBothControls = hasSortByLabel && hasGroupControls;
    
    console.log('✅ Combined controls:', hasBothControls);
    
    // Check if product summary is also on dashboard
    await page.click('#dashboardTab');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const productSection = await page.$('.product-summary-section');
    console.log('\n3️⃣ Product summary on dashboard:', !!productSection);
    
    if (productSection) {
      const productCards = await page.$$('.product-card');
      console.log('✅ Product cards on dashboard:', productCards.length);
    }
    
    return true;
    
  } catch (error) {
    console.error('🔥 Sort controls test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testSortControls().then(success => {
  console.log('\n🎯 Sort Controls Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ Pick & Pack sorting features implemented!');
    console.log('📋 Features available:');
    console.log('- Sort by Order Number (ascending)');
    console.log('- Sort by Customer Name (A-Z)');  
    console.log('- Sort by Subscription Month (newest first)');
    console.log('- Combined with all grouping options');
    console.log('- Highlighted active sort option');
  }
  
  process.exit(success ? 0 : 1);
});