const puppeteer = require('puppeteer');

async function testCompleteDashboard() {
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
    console.log('🧪 Running comprehensive dashboard test...');
    
    // Test 1: Dashboard loads with data
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    await page.waitForSelector('#content', { timeout: 10000 });
    
    // Check for error messages
    const errorElement = await page.$('.error');
    if (errorElement) {
      throw new Error('Found error on dashboard');
    }
    
    // Check for main stats cards
    const statsCards = await page.$$('.stat-card:not(.custom-widget)');
    if (statsCards.length < 3) {
      throw new Error(`Expected 3 main stats cards, found ${statsCards.length}`);
    }
    
    // Get stats values
    const stats = {};
    for (let i = 0; i < 3; i++) {
      const title = await page.evaluate(el => el.querySelector('h3')?.textContent, statsCards[i]);
      const value = await page.evaluate(el => el.querySelector('.stat-value')?.textContent, statsCards[i]);
      stats[title] = parseInt(value);
    }
    
    console.log('✅ Main stats:', JSON.stringify(stats));
    
    // Test 2: Widget configuration
    const configButton = await page.waitForSelector('button[onclick="openConfigPanel()"]');
    await configButton.click();
    
    await page.waitForSelector('.config-panel.open', { timeout: 5000 });
    
    // Get available tags and variants
    await page.waitForSelector('#tagSelect option:not([value=""])', { timeout: 5000 });
    await page.waitForSelector('#variantSelect option:not([value=""])', { timeout: 5000 });
    
    const tagOptions = await page.$$eval('#tagSelect option:not([value=""])', options => 
      options.map(opt => opt.value)
    );
    const variantOptions = await page.$$eval('#variantSelect option:not([value=""])', options => 
      options.map(opt => opt.value)
    );
    
    console.log('✅ Available tags:', tagOptions.length);
    console.log('✅ Available variants:', variantOptions.length);
    
    // Add a tag widget
    await page.select('#tagSelect', tagOptions[0]);
    await page.type('#tagLabel', 'Subscription Orders');
    await page.click('button[onclick="addTagWidget()"]');
    
    // Add a variant widget
    await page.select('#variantSelect', variantOptions[0]);
    await page.type('#variantLabel', 'Coffee Bean Orders');
    await page.click('button[onclick="addVariantWidget()"]');
    
    // Save configuration
    await page.click('button[onclick="saveConfiguration()"]');
    
    // Handle alert
    page.on('dialog', async dialog => {
      console.log('✅ Got save confirmation:', dialog.message());
      await dialog.accept();
    });
    
    // Close config panel
    await page.click('button[onclick="closeConfigPanel()"]');
    
    // Wait for panel to close
    await page.waitForSelector('.config-panel:not(.open)', { timeout: 5000 });
    
    // Test 3: Refresh to see new widgets
    await page.click('button[onclick="refreshData()"]');
    
    // Wait for refresh to complete
    await page.waitForTimeout(2000);
    
    // Check for custom widgets
    const customWidgets = await page.$$('.stat-card.custom-widget');
    if (customWidgets.length < 2) {
      throw new Error(`Expected 2 custom widgets, found ${customWidgets.length}`);
    }
    
    console.log('✅ Custom widgets created:', customWidgets.length);
    
    // Test 4: Demo mode indicator
    const demoIndicator = await page.$('#demo-indicator');
    const demoVisible = await page.evaluate(el => el.style.display !== 'none', demoIndicator);
    
    if (!demoVisible) {
      throw new Error('Demo mode indicator not visible');
    }
    
    console.log('✅ Demo mode indicator visible');
    
    console.log('🎉 All tests passed! Dashboard is fully functional.');
    return true;
    
  } catch (error) {
    console.error('🔥 Comprehensive test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the comprehensive test
testCompleteDashboard().then(success => {
  console.log(success ? '✅ All tests passed!' : '❌ Tests failed!');
  process.exit(success ? 0 : 1);
});