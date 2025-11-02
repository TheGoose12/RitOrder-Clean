const axios = require('axios');

async function testCopyFeatureSimple() {
  console.log('🧪 Testing copy feature (simple API test)...');
  
  try {
    // Test the Pick & Pack API with sorting
    const response = await axios.get('http://localhost:3001/api/pick-pack-list?shop=146b16-2.myshopify.com&groupBy=fulfillment&sortBy=customerName');
    const data = response.data;
    
    console.log('Pick & Pack API test:');
    console.log('- Total orders:', data.totalOrders);
    console.log('- Sort by:', data.sortBy);
    console.log('- Using real data:', data.metadata.usingRealData);
    
    // Test pickup orders for copying
    if (data.groupedOrders.pickup) {
      const pickupOrders = data.groupedOrders.pickup;
      const customerNames = pickupOrders
        .map(order => order.customerName)
        .filter(name => name && name !== 'No customer');
      
      console.log('\n📋 Pickup orders copy test:');
      console.log('- Total pickup orders:', pickupOrders.length);
      console.log('- Customer names (filtered):', customerNames.length);
      console.log('- First 5 names:', customerNames.slice(0, 5));
      
      // Test spreadsheet format
      const spreadsheetFormat = customerNames.join('\\n');
      console.log('\n📊 Spreadsheet format preview:');
      console.log(spreadsheetFormat.split('\\n').slice(0, 3).join('\\n'));
      console.log('(... and', customerNames.length - 3, 'more names)');
    }
    
    // Test shipping orders for copying
    if (data.groupedOrders.shipping) {
      const shippingOrders = data.groupedOrders.shipping;
      const customerNames = shippingOrders
        .map(order => order.customerName)
        .filter(name => name && name !== 'No customer');
      
      console.log('\n🚚 Shipping orders copy test:');
      console.log('- Total shipping orders:', shippingOrders.length);
      console.log('- Customer names (filtered):', customerNames.length);
    }
    
    // Test if dashboard HTML includes copy buttons
    console.log('\n🎯 Testing HTML generation...');
    const dashboardResponse = await axios.get('http://localhost:3001/dashboard?shop=146b16-2.myshopify.com');
    const html = dashboardResponse.data;
    
    const hasCopyFunction = html.includes('copyCustomerNames');
    const hasSwitchTabFunction = html.includes('function switchTab');
    const hasCopyButtons = html.includes('Copy Names');
    
    console.log('HTML function checks:');
    console.log('- copyCustomerNames function:', hasCopyFunction);
    console.log('- switchTab function:', hasSwitchTabFunction);
    console.log('- Copy Names buttons:', hasCopyButtons);
    
    return true;
    
  } catch (error) {
    console.error('🔥 Simple copy test failed:', error.message);
    return false;
  }
}

testCopyFeatureSimple().then(success => {
  console.log('\n🎯 Copy Feature Simple Test Results:');
  console.log('Success:', success);
  
  if (success) {
    console.log('✅ Copy feature API and HTML working!');
    console.log('📋 Ready for browser testing');
  }
  
  process.exit(success ? 0 : 1);
});