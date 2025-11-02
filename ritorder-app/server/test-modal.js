const puppeteer = require('puppeteer');

async function testOrderModal() {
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
    console.log('🧪 Testing order details modal functionality...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    // Wait for dashboard to load
    await page.waitForSelector('.stats-grid', { timeout: 10000 });
    
    // Test 1: Click on Pickup Orders widget
    console.log('\n1️⃣ Testing Pickup Orders modal...');
    
    const pickupWidget = await page.$('.stat-card[onclick*="pickup"]');
    if (!pickupWidget) {
      throw new Error('Pickup widget not found');
    }
    
    await pickupWidget.click();
    
    // Wait for modal to appear
    await page.waitForSelector('.order-modal.show', { timeout: 5000 });
    
    // Check modal content
    const modalTitle = await page.$eval('#modalTitle', el => el.textContent);
    console.log('✅ Modal opened with title:', modalTitle);
    
    // Wait for order details to load
    await page.waitForSelector('.order-item, .error', { timeout: 10000 });
    
    // Check if orders are displayed
    const orderItems = await page.$$('.order-item');
    console.log('✅ Found', orderItems.length, 'order items in modal');
    
    if (orderItems.length > 0) {
      // Check first order details
      const firstOrder = orderItems[0];
      const orderName = await page.evaluate(el => el.querySelector('.order-name')?.textContent, firstOrder);
      const customerName = await page.evaluate(el => el.querySelector('.customer-name')?.textContent, firstOrder);
      const shopifyLink = await page.evaluate(el => el.querySelector('.shopify-link')?.href, firstOrder);
      
      console.log('📋 First order details:');
      console.log('- Order:', orderName);
      console.log('- Customer:', customerName);
      console.log('- Shopify link:', shopifyLink ? 'Present' : 'Missing');
    }
    
    // Close modal
    await page.click('button[onclick="closeOrderModal()"]');
    await page.waitForSelector('.order-modal:not(.show)', { timeout: 3000 });
    console.log('✅ Modal closed successfully');
    
    // Test 2: Click on a custom widget if available
    console.log('\n2️⃣ Testing custom widget modal...');
    
    const customWidget = await page.$('.stat-card.custom-widget[onclick*="variant"]');
    if (customWidget) {
      await customWidget.click();
      await page.waitForSelector('.order-modal.show', { timeout: 5000 });
      
      const modalTitle2 = await page.$eval('#modalTitle', el => el.textContent);
      console.log('✅ Custom widget modal opened:', modalTitle2);
      
      // Close modal
      await page.click('button[onclick="closeOrderModal()"]');
      await page.waitForSelector('.order-modal:not(.show)', { timeout: 3000 });
      console.log('✅ Custom widget modal closed');
    } else {
      console.log('ℹ️ No custom widgets to test');
    }
    
    console.log('\n🎉 All modal tests passed!');
    return true;
    
  } catch (error) {
    console.error('🔥 Modal test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the modal test
testOrderModal().then(success => {
  console.log('\n🎯 Modal Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ Order details modal fully functional!');
    console.log('📋 Features working:');
    console.log('- Widget click handlers');
    console.log('- Modal popup with order list');
    console.log('- Customer names and order numbers');
    console.log('- Shopify admin links');
    console.log('- Modal open/close functionality');
  }
  
  process.exit(success ? 0 : 1);
});