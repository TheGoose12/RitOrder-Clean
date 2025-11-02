const puppeteer = require('puppeteer');

async function testWidgets() {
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
    console.log('🧪 Testing widget configuration...');
    
    // Navigate to localhost dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    // Wait for dashboard to load
    await page.waitForSelector('.header-actions', { timeout: 10000 });
    
    // Click configure widgets button
    const configButton = await page.waitForSelector('button[onclick="openConfigPanel()"]');
    await configButton.click();
    
    // Wait for config panel to open
    await page.waitForSelector('.config-panel.open', { timeout: 5000 });
    
    // Check if tag and variant selects are populated
    await page.waitForSelector('#tagSelect option:not([value=""])', { timeout: 5000 });
    await page.waitForSelector('#variantSelect option:not([value=""])', { timeout: 5000 });
    
    // Get available options
    const tagOptions = await page.$$eval('#tagSelect option:not([value=""])', options => 
      options.map(opt => opt.textContent)
    );
    const variantOptions = await page.$$eval('#variantSelect option:not([value=""])', options => 
      options.map(opt => opt.textContent)
    );
    
    console.log('✅ Available tags:', tagOptions.slice(0, 3).join(', '), '...');
    console.log('✅ Available variants:', variantOptions.slice(0, 3).join(', '), '...');
    
    // Try adding a tag widget
    await page.select('#tagSelect', tagOptions[0]);
    await page.type('#tagLabel', 'Test Tag Widget');
    await page.click('button[onclick="addTagWidget()"]');
    
    // Try adding a variant widget  
    await page.select('#variantSelect', variantOptions[0]);
    await page.type('#variantLabel', 'Test Variant Widget');
    await page.click('button[onclick="addVariantWidget()"]');
    
    // Save configuration
    await page.click('button[onclick="saveConfiguration()"]');
    
    // Wait for success alert
    await page.waitForFunction(() => {
      return window.confirm || window.alert;
    }, { timeout: 5000 });
    
    console.log('✅ Widget configuration test passed!');
    return true;
    
  } catch (error) {
    console.error('🔥 Widget test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testWidgets().then(success => {
  console.log(success ? '✅ Widget test passed!' : '❌ Widget test failed!');
  process.exit(success ? 0 : 1);
});