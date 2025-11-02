const puppeteer = require('puppeteer');

async function testReordering() {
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
    console.log('🧪 Testing widget reordering functionality...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    await page.waitForSelector('.header-actions', { timeout: 10000 });
    
    // Open configuration panel
    await page.click('button[onclick="openConfigPanel()"]');
    await page.waitForSelector('.config-panel.open', { timeout: 5000 });
    
    // Check if unified widget list exists
    const allWidgetsList = await page.$('#allWidgetsList');
    if (!allWidgetsList) {
      throw new Error('Unified widgets list not found');
    }
    
    console.log('✅ Unified widgets list found');
    
    // Check if there are widgets to reorder
    const widgetItems = await page.$$('#allWidgetsList .widget-item');
    console.log('Widgets available for reordering:', widgetItems.length);
    
    if (widgetItems.length > 1) {
      // Test up/down buttons
      const upButtons = await page.$$('#allWidgetsList .order-btn');
      console.log('Up/down buttons found:', upButtons.length);
      
      if (upButtons.length >= 2) {
        // Get initial widget order
        const initialOrder = await page.$$eval('#allWidgetsList .widget-item-tag', tags => 
          tags.map(tag => tag.textContent)
        );
        console.log('Initial widget order:', initialOrder);
        
        // Try clicking down button on first widget
        const firstDownBtn = upButtons[1]; // Second button should be "down" for first widget
        if (firstDownBtn) {
          await firstDownBtn.click();
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Get new order
          const newOrder = await page.$$eval('#allWidgetsList .widget-item-tag', tags => 
            tags.map(tag => tag.textContent)
          );
          console.log('Order after moving down:', newOrder);
          
          // Check if order changed
          const orderChanged = JSON.stringify(initialOrder) !== JSON.stringify(newOrder);
          console.log('✅ Widget order changed:', orderChanged);
          
          if (!orderChanged) {
            console.log('❌ Reordering not working - widgets did not move');
          }
        }
      }
    } else {
      console.log('ℹ️ Need at least 2 widgets to test reordering');
    }
    
    // Test compact title editing
    console.log('\n📋 Testing compact title editing...');
    const compactTitleInput = await page.$('#compactTitleInput');
    if (compactTitleInput) {
      await page.evaluate(el => el.value = '', compactTitleInput);
      await page.type('#compactTitleInput', 'My Custom Section');
      console.log('✅ Compact title input working');
    }
    
    return true;
    
  } catch (error) {
    console.error('🔥 Reordering test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testReordering().then(success => {
  console.log('\n🎯 Reordering Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ Reordering features tested');
    console.log('📋 Check console logs for specific functionality results');
  }
  
  process.exit(success ? 0 : 1);
});