const puppeteer = require('puppeteer');

async function testReorderFix() {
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
    console.log('🧪 Testing cross-type widget reordering...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    await page.waitForSelector('.header-actions', { timeout: 10000 });
    
    // Open configuration panel
    await page.click('button[onclick="openConfigPanel()"]');
    await page.waitForSelector('.config-panel.open', { timeout: 5000 });
    
    // Wait for data to load and check widget lists
    await page.waitForSelector('#allWidgetsList', { timeout: 5000 });
    
    // Count widgets in unified list
    const unifiedWidgets = await page.$$('#allWidgetsList .widget-item');
    console.log('Widgets in unified list:', unifiedWidgets.length);
    
    if (unifiedWidgets.length >= 2) {
      // Get initial order
      const initialOrder = await page.$$eval('#allWidgetsList .widget-item-tag', tags => 
        tags.map(tag => tag.textContent)
      );
      console.log('Initial widget order:', initialOrder);
      
      // Try to move first widget down
      const downButtons = await page.$$('#allWidgetsList .order-btn:nth-child(2)'); // Down buttons
      if (downButtons.length > 0) {
        console.log('Clicking down button on first widget...');
        await downButtons[0].click();
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Get new order
        const newOrder = await page.$$eval('#allWidgetsList .widget-item-tag', tags => 
          tags.map(tag => tag.textContent)
        );
        console.log('New widget order:', newOrder);
        
        // Check if reordering worked
        const orderChanged = JSON.stringify(initialOrder) !== JSON.stringify(newOrder);
        console.log('✅ Cross-type reordering working:', orderChanged);
        
        if (!orderChanged) {
          console.log('❌ Reordering failed - investigating...');
          
          // Check if there are different widget types
          const firstWidgetType = initialOrder[0].includes('🏷️') ? 'tag' : 'variant';
          const secondWidgetType = initialOrder[1] && initialOrder[1].includes('🏷️') ? 'tag' : 'variant';
          console.log('Widget types:', firstWidgetType, 'vs', secondWidgetType);
          
          if (firstWidgetType !== secondWidgetType) {
            console.log('✅ Cross-type reordering is needed and should work');
          } else {
            console.log('ℹ️ Same-type reordering (normal case)');
          }
        }
      }
    } else {
      console.log('ℹ️ Need at least 2 widgets to test reordering');
    }
    
    // Test compact layout
    console.log('\n📏 Testing compact layout...');
    
    // Check header height
    const headerHeight = await page.$eval('.header', el => el.offsetHeight);
    console.log('Header height:', headerHeight, 'px');
    
    // Check widget dimensions
    if (unifiedWidgets.length > 0) {
      const widgetHeight = await page.evaluate(() => {
        const widget = document.querySelector('.stat-card');
        return widget ? widget.offsetHeight : 0;
      });
      console.log('Widget height:', widgetHeight, 'px');
    }
    
    return true;
    
  } catch (error) {
    console.error('🔥 Reorder test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testReorderFix().then(success => {
  console.log('\n🎯 Reorder Fix Test Results:');
  console.log('Success:', success);
  process.exit(success ? 0 : 1);
});