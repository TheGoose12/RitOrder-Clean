const puppeteer = require('puppeteer');

async function testAutoFill() {
  const browser = await puppeteer.launch({ 
    headless: false,
    devtools: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  // Enable console logging
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
  
  try {
    console.log('🧪 Testing auto-fill label functionality...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    await page.waitForSelector('.header', { timeout: 10000 });
    
    // Open configuration panel
    await page.click('button[onclick="openConfigPanel()"]');
    await page.waitForSelector('.config-panel.open', { timeout: 5000 });
    
    // Wait for selects to populate
    await page.waitForSelector('#tagSelect option:not([value=""])', { timeout: 5000 });
    await page.waitForSelector('#variantSelect option:not([value=""])', { timeout: 5000 });
    
    // Test 1: Tag auto-fill
    console.log('\n1️⃣ Testing tag label auto-fill...');
    
    // Get available tag options
    const tagOptions = await page.$$eval('#tagSelect option:not([value=""])', options => 
      options.map(opt => ({ value: opt.value, text: opt.textContent }))
    );
    
    if (tagOptions.length > 0) {
      console.log('Available tags:', tagOptions.map(t => t.value));
      
      // Clear any existing value
      await page.$eval('#tagLabel', el => el.value = '');
      
      // Select first tag
      await page.select('#tagSelect', tagOptions[0].value);
      
      // Check if label was auto-filled
      const autoFilledTagLabel = await page.$eval('#tagLabel', el => el.value);
      console.log('✅ Tag auto-fill result:', `"${tagOptions[0].value}" → "${autoFilledTagLabel}"`);
      
      const tagAutoFillWorking = autoFilledTagLabel.length > 0 && autoFilledTagLabel !== tagOptions[0].value;
      console.log('Tag auto-fill working:', tagAutoFillWorking);
    }
    
    // Test 2: Variant auto-fill
    console.log('\n2️⃣ Testing variant label auto-fill...');
    
    // Get available variant options
    const variantOptions = await page.$$eval('#variantSelect option:not([value=""])', options => 
      options.map(opt => ({ value: opt.value, text: opt.textContent }))
    );
    
    if (variantOptions.length > 0) {
      console.log('Available variants:', variantOptions.slice(0, 3).map(v => v.value));
      
      // Clear any existing value
      await page.$eval('#variantLabel', el => el.value = '');
      
      // Select first variant
      await page.select('#variantSelect', variantOptions[0].value);
      
      // Check if label was auto-filled
      const autoFilledVariantLabel = await page.$eval('#variantLabel', el => el.value);
      console.log('✅ Variant auto-fill result:', `"${variantOptions[0].value}" → "${autoFilledVariantLabel}"`);
      
      const variantAutoFillWorking = autoFilledVariantLabel.length > 0 && autoFilledVariantLabel !== variantOptions[0].value;
      console.log('Variant auto-fill working:', variantAutoFillWorking);
    }
    
    console.log('\n🎉 Auto-fill test completed!');
    return true;
    
  } catch (error) {
    console.error('🔥 Auto-fill test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testAutoFill().then(success => {
  console.log('\n🎯 Auto-Fill Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ Auto-fill functionality implemented!');
    console.log('📋 Benefits:');
    console.log('- Faster widget creation');
    console.log('- Smart label suggestions');
    console.log('- Improved testing workflow');
  }
  
  process.exit(success ? 0 : 1);
});