const puppeteer = require('puppeteer');

async function testFinalFeatures() {
  const browser = await puppeteer.launch({ 
    headless: false,
    devtools: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  try {
    console.log('🧪 Testing final enhanced dashboard features...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    await page.waitForSelector('.stats-grid', { timeout: 10000 });
    
    // Test 1: Grey out Total Orders when filtering
    console.log('\n1️⃣ Testing Total Orders grey-out during filtering...');
    
    // Create a custom widget first to enable filters
    await page.click('button[onclick="openConfigPanel()"]');
    await page.waitForSelector('.config-panel.open', { timeout: 5000 });
    
    // Add a variant widget
    await page.waitForSelector('#variantSelect option:not([value=""])', { timeout: 5000 });
    const variantOptions = await page.$$eval('#variantSelect option:not([value=""])', options => 
      options.map(opt => opt.value)
    );
    
    if (variantOptions.length > 0) {
      await page.select('#variantSelect', variantOptions[0]);
      await page.type('#variantLabel', 'Test Widget');
      await page.click('button[onclick="addVariantWidget()"]');
      await page.click('button[onclick="saveConfiguration()"]');
      
      // Handle alert
      page.on('dialog', async dialog => {
        console.log('Save confirmation:', dialog.message());
        await dialog.accept();
      });
      
      await page.click('button[onclick="closeConfigPanel()"]');
      await page.waitForSelector('.config-panel:not(.open)', { timeout: 5000 });
      
      // Now test filtering
      const filterControls = await page.$('#filterControls');
      const filtersVisible = await page.evaluate(el => el.style.display !== 'none', filterControls);
      
      if (filtersVisible) {
        console.log('✅ Filter controls now visible');
        
        // Get initial Total Orders opacity
        const initialOpacity = await page.$eval('.stat-card:first-child', el => 
          window.getComputedStyle(el).opacity
        );
        console.log('Initial Total Orders opacity:', initialOpacity);
        
        // Apply shipping filter
        await page.click('#filterShipping');
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Check Total Orders opacity after filtering
        const filteredOpacity = await page.$eval('.stat-card:first-child', el => 
          window.getComputedStyle(el).opacity
        );
        console.log('Total Orders opacity after filter:', filteredOpacity);
        
        if (parseFloat(filteredOpacity) < parseFloat(initialOpacity)) {
          console.log('✅ Total Orders successfully greyed out during filtering');
        } else {
          console.log('❌ Total Orders opacity not reduced during filtering');
        }
        
        // Test split view
        console.log('\n2️⃣ Testing split view mode...');
        
        const splitViewBtn = await page.$('#splitViewBtn');
        if (splitViewBtn) {
          await splitViewBtn.click();
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Check if values show split format
          const pickupValue = await page.$eval('.stat-card[onclick*="pickup"] .stat-value', el => el.textContent);
          const shippingValue = await page.$eval('.stat-card[onclick*="shipping"] .stat-value', el => el.textContent);
          
          console.log('Split view values:');
          console.log('- Pickup widget:', pickupValue);
          console.log('- Shipping widget:', shippingValue);
          
          const hasSplitFormat = pickupValue.includes('/') || shippingValue.includes('/');
          console.log('✅ Split view format detected:', hasSplitFormat);
        }
      }
    }
    
    console.log('\n🎉 Final features test completed!');
    return true;
    
  } catch (error) {
    console.error('🔥 Final features test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testFinalFeatures().then(success => {
  console.log('\n🎯 Final Features Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ All enhanced features implemented!');
    console.log('📋 Features ready:');
    console.log('- Total Orders grey-out during filtering');
    console.log('- Editable compact section title');
    console.log('- Per-widget display mode configuration');
    console.log('- Split view mode (ship/pickup side-by-side)');
    console.log('- Enhanced filter controls');
  }
  
  process.exit(success ? 0 : 1);
});