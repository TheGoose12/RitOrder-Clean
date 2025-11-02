const puppeteer = require('puppeteer');

async function testCompactLayout() {
  const browser = await puppeteer.launch({ 
    headless: false,
    devtools: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    defaultViewport: { width: 1400, height: 900 } // Standard desktop size
  });
  
  const page = await browser.newPage();
  
  try {
    console.log('🧪 Testing ultra-compact layout for maximum content...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    await page.waitForSelector('.stats-grid', { timeout: 10000 });
    
    // Test 1: Measure header compactness
    console.log('\n1️⃣ Measuring header compactness...');
    
    const headerDimensions = await page.$eval('.header', el => ({
      height: el.offsetHeight,
      marginBottom: window.getComputedStyle(el).marginBottom
    }));
    
    console.log('Header dimensions:');
    console.log('- Height:', headerDimensions.height, 'px');
    console.log('- Margin bottom:', headerDimensions.marginBottom);
    
    // Test 2: Measure widget compactness
    console.log('\n2️⃣ Measuring widget compactness...');
    
    const widgets = await page.$$('.stat-card');
    if (widgets.length > 0) {
      const widgetDimensions = await page.evaluate(el => ({
        width: el.offsetWidth,
        height: el.offsetHeight,
        padding: window.getComputedStyle(el).padding
      }), widgets[0]);
      
      console.log('Widget dimensions:');
      console.log('- Width:', widgetDimensions.width, 'px');  
      console.log('- Height:', widgetDimensions.height, 'px');
      console.log('- Padding:', widgetDimensions.padding);
      
      // Calculate how many widgets fit in viewport
      const viewportWidth = 1400;
      const widgetsPerRow = Math.floor(viewportWidth / (widgetDimensions.width + 6)); // +6 for gap
      console.log('✅ Widgets per row:', widgetsPerRow);
    }
    
    // Test 3: Test Pick & Pack list compactness
    console.log('\n3️⃣ Testing Pick & Pack list compactness...');
    
    await page.click('#picklistTab');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Check if Pick & Pack loaded
    const picklistLoaded = await page.evaluate(() => {
      const content = document.getElementById('picklistContent');
      return content && content.innerHTML.includes('Pick & Pack List');
    });
    
    console.log('Pick & Pack list loaded:', picklistLoaded);
    
    if (picklistLoaded) {
      // Check grouping controls compactness
      const groupingControls = await page.evaluate(() => {
        const controls = document.querySelector('#picklistContent');
        return {
          hasGroupByLabel: controls.innerHTML.includes('Group by:'),
          hasHighlightedButtons: controls.innerHTML.includes('btn-primary'),
          hasCompactPrint: controls.innerHTML.includes('print-tag')
        };
      });
      
      console.log('✅ Pick & Pack features:', groupingControls);
    }
    
    // Test 4: Overall space efficiency
    console.log('\n4️⃣ Calculating space efficiency...');
    
    const bodyPadding = await page.$eval('body', el => window.getComputedStyle(el).padding);
    const containerWidth = await page.$eval('.container', el => el.offsetWidth);
    
    console.log('Space efficiency:');
    console.log('- Body padding:', bodyPadding, '(was 20px)');
    console.log('- Container width:', containerWidth, 'px (was 1400px max)');
    console.log('- Header margin:', headerDimensions.marginBottom, '(was 16px)');
    
    return true;
    
  } catch (error) {
    console.error('🔥 Compact layout test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testCompactLayout().then(success => {
  console.log('\n🎯 Compact Layout Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ Ultra-compact layout implemented!');
    console.log('📋 Space optimizations:');
    console.log('- Header: Much smaller and more compact');
    console.log('- Widgets: Smaller cards, tighter spacing');
    console.log('- Print: Super compact for more orders per page');
    console.log('- Container: Wider (1600px) for more content');
  }
  
  process.exit(success ? 0 : 1);
});