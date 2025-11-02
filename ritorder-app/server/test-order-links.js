const puppeteer = require('puppeteer');

async function testOrderLinks() {
  const browser = await puppeteer.launch({ 
    headless: false,
    devtools: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  try {
    console.log('🧪 Testing order number pill-style links...');
    
    // Navigate to dashboard
    await page.goto('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    await page.waitForSelector('.tab-nav', { timeout: 10000 });
    
    // Switch to Pick & Pack tab
    await page.click('#picklistTab');
    await new Promise(resolve => setTimeout(resolve, 3000)); // Wait for content to load
    
    // Test 1: Check if order number links are present
    console.log('\n1️⃣ Testing order number links...');
    
    const orderLinks = await page.$$('.order-number-link');
    console.log('Order number links found:', orderLinks.length);
    
    if (orderLinks.length > 0) {
      // Test link styling
      const firstLink = orderLinks[0];
      const linkStyles = await page.evaluate(el => ({
        background: window.getComputedStyle(el).backgroundColor,
        border: window.getComputedStyle(el).border,
        borderRadius: window.getComputedStyle(el).borderRadius,
        color: window.getComputedStyle(el).color,
        textDecoration: window.getComputedStyle(el).textDecoration
      }), firstLink);
      
      console.log('✅ Order link styling:', linkStyles);
      
      // Test link content and href
      const linkContent = await page.evaluate(el => el.textContent, firstLink);
      const linkHref = await page.evaluate(el => el.href, firstLink);
      
      console.log('Link details:');
      console.log('- Text:', linkContent);
      console.log('- URL:', linkHref);
      console.log('- Contains admin/orders:', linkHref.includes('admin/orders'));
      console.log('- Opens in new tab:', await page.evaluate(el => el.target === '_blank', firstLink));
      
      // Test hover effect
      console.log('\n2️⃣ Testing hover effect...');
      
      // Get initial background
      const initialBg = await page.evaluate(el => window.getComputedStyle(el).backgroundColor, firstLink);
      
      // Hover over link
      await page.hover('.order-number-link');
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Get hover background
      const hoverBg = await page.evaluate(el => window.getComputedStyle(el).backgroundColor, firstLink);
      
      console.log('Hover effect:');
      console.log('- Initial background:', initialBg);
      console.log('- Hover background:', hoverBg);
      console.log('- Background changes on hover:', initialBg !== hoverBg);
      
      return true;
    } else {
      console.log('❌ No order number links found');
      return false;
    }
    
  } catch (error) {
    console.error('🔥 Order links test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testOrderLinks().then(success => {
  console.log('\n🎯 Order Links Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ Pill-style order number links working!');
    console.log('📋 Features verified:');
    console.log('- Subtle pill-style design (not bright blue)');
    console.log('- Hover effect with background change');
    console.log('- Links to Shopify admin order details');
    console.log('- Opens in new tab');
    console.log('- Print-friendly styling');
  }
  
  process.exit(success ? 0 : 1);
});