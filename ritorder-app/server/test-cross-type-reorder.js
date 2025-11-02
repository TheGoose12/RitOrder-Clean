const puppeteer = require('puppeteer');

async function testCrossTypeReordering() {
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
    console.log('🧪 Testing cross-type widget reordering specifically...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    await page.waitForSelector('.header-actions', { timeout: 10000 });
    
    // Open configuration panel
    await page.click('button[onclick="openConfigPanel()"]');
    await page.waitForSelector('.config-panel.open', { timeout: 5000 });
    
    // Wait for unified widget list
    await page.waitForSelector('#allWidgetsList', { timeout: 5000 });
    
    // Get widget order before reordering
    const initialOrder = await page.$$eval('#allWidgetsList .widget-item-tag', tags => 
      tags.map(tag => tag.textContent)
    );
    console.log('Initial order:', initialOrder);
    
    // Find first tag widget and first variant widget positions
    let tagWidgetIndex = -1;
    let variantWidgetIndex = -1;
    
    initialOrder.forEach((widgetName, index) => {
      if (widgetName.includes('🏷️') && tagWidgetIndex === -1) {
        tagWidgetIndex = index;
      }
      if (widgetName.includes('📦') && variantWidgetIndex === -1) {
        variantWidgetIndex = index;
      }
    });
    
    console.log('First tag widget at index:', tagWidgetIndex);
    console.log('First variant widget at index:', variantWidgetIndex);
    
    // Test cross-type reordering: move tag widget to position of variant widget
    if (tagWidgetIndex !== -1 && variantWidgetIndex !== -1 && tagWidgetIndex !== variantWidgetIndex) {
      console.log('\n🔄 Testing cross-type reordering...');
      
      // If tag is before variant, move tag down
      // If tag is after variant, move tag up
      const direction = tagWidgetIndex < variantWidgetIndex ? 1 : -1; // 1 = down, -1 = up
      const targetButtonIndex = direction === 1 ? (tagWidgetIndex * 2) + 1 : (tagWidgetIndex * 2); // Each widget has 2 buttons (up, down)
      
      const allButtons = await page.$$('#allWidgetsList .order-btn');
      console.log('Total order buttons found:', allButtons.length);
      
      if (allButtons.length > targetButtonIndex) {
        console.log(`Clicking ${direction === 1 ? 'down' : 'up'} button for tag widget...`);
        
        // Click multiple times to move tag widget next to variant widget
        const clicksNeeded = Math.abs(variantWidgetIndex - tagWidgetIndex);
        console.log('Clicks needed to cross types:', clicksNeeded);
        
        for (let i = 0; i < clicksNeeded; i++) {
          await allButtons[targetButtonIndex].click();
          await new Promise(resolve => setTimeout(resolve, 500));
          console.log(`Click ${i + 1} completed`);
        }
        
        // Get final order
        const finalOrder = await page.$$eval('#allWidgetsList .widget-item-tag', tags => 
          tags.map(tag => tag.textContent)
        );
        console.log('Final order:', finalOrder);
        
        // Check if cross-type reordering occurred
        const tagMovedPastVariant = finalOrder.some((widget, index) => {
          const isTag = widget.includes('🏷️');
          const nextIsVariant = finalOrder[index + 1] && finalOrder[index + 1].includes('📦');
          const prevIsVariant = finalOrder[index - 1] && finalOrder[index - 1].includes('📦');
          return isTag && (nextIsVariant || prevIsVariant);
        });
        
        console.log('✅ Cross-type reordering achieved:', tagMovedPastVariant);
        
        if (!tagMovedPastVariant) {
          console.log('❌ Cross-type reordering failed - tags and variants still separated');
        }
        
        return tagMovedPastVariant;
      }
    } else {
      console.log('❌ Cannot test cross-type reordering - need both tag and variant widgets');
      return false;
    }
    
  } catch (error) {
    console.error('🔥 Cross-type reorder test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testCrossTypeReordering().then(success => {
  console.log('\n🎯 Cross-Type Reordering Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ Cross-type reordering is working correctly!');
  } else {
    console.log('❌ Cross-type reordering needs to be fixed');
  }
  
  process.exit(success ? 0 : 1);
});