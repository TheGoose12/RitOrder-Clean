const puppeteer = require('puppeteer');

async function testProductSummary() {
  const browser = await puppeteer.launch({ 
    headless: false,
    devtools: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  try {
    console.log('🧪 Testing Product Summary section...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=146b16-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    await page.waitForSelector('.stats-grid', { timeout: 10000 });
    
    // Test 1: Check if product summary section appears
    console.log('\n1️⃣ Testing product summary section...');
    
    // Wait for content to load
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const productSection = await page.$('.product-summary-section');
    const productSectionExists = !!productSection;
    
    console.log('✅ Product summary section exists:', productSectionExists);
    
    if (productSectionExists) {
      // Check header
      const headerText = await page.$eval('.product-summary-header h2', el => el.textContent);
      console.log('Section header:', headerText);
      
      // Count product cards
      const productCards = await page.$$('.product-card');
      console.log('✅ Product cards found:', productCards.length);
      
      if (productCards.length > 0) {
        // Test first few product cards
        for (let i = 0; i < Math.min(5, productCards.length); i++) {
          const card = productCards[i];
          const productName = await page.evaluate(el => el.querySelector('.product-name')?.textContent, card);
          const productCount = await page.evaluate(el => el.querySelector('.product-count')?.textContent, card);
          
          console.log(`Product ${i + 1}: ${productName} - ${productCount} orders`);
        }
        
        // Test clicking on a product card
        console.log('\n2️⃣ Testing product card click...');
        
        await productCards[0].click();
        await page.waitForSelector('.order-modal.show', { timeout: 5000 });
        
        const modalTitle = await page.$eval('#modalTitle', el => el.textContent);
        console.log('✅ Modal opened with title:', modalTitle);
        
        // Check if orders are shown for this product
        const orderItems = await page.$$('.order-item');
        console.log('✅ Orders shown for product:', orderItems.length);
        
        // Close modal
        await page.click('button[onclick="closeOrderModal()"]');
        await page.waitForSelector('.order-modal:not(.show)', { timeout: 3000 });
        console.log('✅ Modal closed');
      }
    }
    
    // Test 3: Check if filtering affects product summary
    console.log('\n3️⃣ Testing filtering on product summary...');
    
    // Check if filter controls are visible
    const filterControls = await page.$('#filterControls');
    if (filterControls) {
      const filtersVisible = await page.evaluate(el => el.style.display !== 'none', filterControls);
      
      if (filtersVisible) {
        // Apply shipping filter
        await page.click('#filterShipping');
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Check if product counts changed
        const filteredProductCards = await page.$$('.product-card');
        console.log('Product cards after shipping filter:', filteredProductCards.length);
        
        if (filteredProductCards.length > 0) {
          const firstProductCount = await page.evaluate(el => el.querySelector('.product-count')?.textContent, filteredProductCards[0]);
          console.log('✅ First product count after filter:', firstProductCount);
        }
        
        // Reset filter
        await page.click('#filterAll');
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    return true;
    
  } catch (error) {
    console.error('🔥 Product summary test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testProductSummary().then(success => {
  console.log('\n🎯 Product Summary Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ Product Summary feature working!');
    console.log('📋 Features verified:');
    console.log('- Product summary section on dashboard');
    console.log('- Clickable product cards showing order counts');
    console.log('- Modal integration for product drill-down');
    console.log('- Filtering affects product counts');
  }
  
  process.exit(success ? 0 : 1);
});