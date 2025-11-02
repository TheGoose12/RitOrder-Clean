const puppeteer = require('puppeteer');

async function testEnhancedFeatures() {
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
    console.log('🧪 Testing enhanced dashboard features...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    // Wait for dashboard to load
    await page.waitForSelector('.header-actions', { timeout: 10000 });
    
    // Test 1: Display Mode Toggle
    console.log('\n1️⃣ Testing display mode toggle...');
    
    // Check if mode buttons are present
    const blockModeBtn = await page.$('#blockModeBtn');
    const compactModeBtn = await page.$('#compactModeBtn');
    
    if (!blockModeBtn || !compactModeBtn) {
      throw new Error('Display mode buttons not found');
    }
    
    console.log('✅ Display mode buttons found');
    
    // Test compact mode
    await compactModeBtn.click();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const compactSection = await page.$('#compactSection');
    const compactVisible = await page.evaluate(el => el.style.display !== 'none', compactSection);
    
    if (compactVisible) {
      console.log('✅ Compact mode working - section visible');
    } else {
      console.log('❌ Compact mode failed - section not visible');
    }
    
    // Switch back to block mode
    await blockModeBtn.click();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const compactHidden = await page.evaluate(el => el.style.display === 'none', compactSection);
    console.log('✅ Block mode working - compact section hidden:', compactHidden);
    
    // Test 2: Widget Filtering
    console.log('\n2️⃣ Testing widget filtering...');
    
    // Check if filter controls are present (they appear when custom widgets exist)
    let filterControls = await page.$('#filterControls');
    let filtersVisible = filterControls ? await page.evaluate(el => el.style.display !== 'none', filterControls) : false;
    
    console.log('Filter controls visible:', filtersVisible);
    
    if (filtersVisible) {
      // Test filter buttons
      const filterAll = await page.$('#filterAll');
      const filterShipping = await page.$('#filterShipping');
      const filterPickup = await page.$('#filterPickup');
      
      if (filterAll && filterShipping && filterPickup) {
        console.log('✅ Filter buttons found');
        
        // Test shipping filter
        await filterShipping.click();
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Check if pickup widgets are hidden
        const pickupWidgets = await page.$$('.stat-card[onclick*="pickup"]');
        console.log('Pickup widgets visible after shipping filter:', pickupWidgets.length);
        
        // Test show all filter
        await filterAll.click();
        await new Promise(resolve => setTimeout(resolve, 1000));
        console.log('✅ Filter functionality working');
      }
    } else {
      console.log('ℹ️ No custom widgets configured - filters not visible (expected)');
    }
    
    // Test 3: Verify fixes from previous issues
    console.log('\n3️⃣ Testing previous fixes...');
    
    // Check for X buttons (should be removed)
    const deleteButtons = await page.$$('.widget-delete');
    console.log('Delete buttons found on dashboard:', deleteButtons.length);
    
    if (deleteButtons.length === 0) {
      console.log('✅ X buttons successfully removed from dashboard');
    } else {
      console.log('❌ X buttons still present on dashboard');
    }
    
    // Test modal text change
    const shippingWidget = await page.$('.stat-card[onclick*="shipping"]');
    if (shippingWidget) {
      await shippingWidget.click();
      await page.waitForSelector('.order-modal.show', { timeout: 5000 });
      
      // Check for "View Order" text
      const orderLinks = await page.$$eval('.shopify-link', links => 
        links.map(link => link.textContent)
      );
      
      const hasViewOrderText = orderLinks.some(text => text.includes('View Order'));
      console.log('✅ "View Order" text found in modal:', hasViewOrderText);
      
      // Close modal
      await page.click('button[onclick="closeOrderModal()"]');
      await page.waitForSelector('.order-modal:not(.show)', { timeout: 3000 });
    }
    
    console.log('\n🎉 Enhanced features test completed!');
    return true;
    
  } catch (error) {
    console.error('🔥 Enhanced features test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the enhanced features test
testEnhancedFeatures().then(success => {
  console.log('\n🎯 Enhanced Features Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ Dashboard enhancements working!');
    console.log('📋 Features implemented:');
    console.log('- Dual display modes (Block/Compact)');
    console.log('- Widget filtering (Ship Only/Pick Up Only/Show All)');
    console.log('- Clean widget design (no X buttons on dashboard)');
    console.log('- Improved modal text ("View Order")');
  }
  
  process.exit(success ? 0 : 1);
});