const axios = require('axios');

async function verifyRealDataPattern() {
  console.log('🧪 Verifying real data pattern matches Shopify orders...');
  
  // Test the API to see what we're actually getting
  try {
    const response = await axios.get('http://localhost:3001/api/orders/stats?shop=ritual-store-2.myshopify.com');
    const data = response.data;
    
    console.log('\n📊 Current API Response:');
    console.log('- Using real data:', data.metadata.usingRealData);
    console.log('- Order count:', data.metadata.orderCount);
    console.log('- Product count:', data.metadata.productCount);
    console.log('- Pickup count:', data.stats.pickup);
    console.log('- Shipping count:', data.stats.shipping);
    
    // Test the order details API for pickup orders
    console.log('\n🔍 Testing pickup orders details...');
    const pickupResponse = await axios.get('http://localhost:3001/api/orders/details?shop=ritual-store-2.myshopify.com&type=pickup');
    const pickupData = pickupResponse.data;
    
    console.log('Pickup orders response:');
    console.log('- Total count:', pickupData.totalCount);
    console.log('- Using real data:', pickupData.metadata.usingRealData);
    
    if (pickupData.orders.length > 0) {
      console.log('\n📋 First 3 pickup orders:');
      pickupData.orders.slice(0, 3).forEach(order => {
        console.log(`- ${order.name}: ${order.customerName} (${order.fulfillmentType})`);
      });
    }
    
    // Expected real order numbers based on your screenshots: #1001, #1002, #1003, #1004, #1005, #1006
    const expectedOrders = ['#1001', '#1002', '#1003', '#1004', '#1005', '#1006'];
    const expectedCustomers = ['Russell Winfield', 'Karine Ruby', 'Ayumu Hirano'];
    
    console.log('\n🎯 Expected vs Actual:');
    console.log('Expected orders:', expectedOrders);
    console.log('Expected customers:', expectedCustomers);
    
    const actualOrders = pickupData.orders.map(o => o.name);
    const actualCustomers = pickupData.orders.map(o => o.customerName.replace('👤 ', ''));
    
    console.log('Actual orders:', actualOrders.slice(0, 6));
    console.log('Actual customers:', [...new Set(actualCustomers)].slice(0, 3));
    
    // Check if we're getting real data
    const hasRealOrderNumbers = actualOrders.some(order => expectedOrders.includes(order));
    const hasRealCustomers = actualCustomers.some(customer => expectedCustomers.includes(customer));
    
    console.log('\n✅ Analysis:');
    console.log('- Real order numbers:', hasRealOrderNumbers);
    console.log('- Real customer names:', hasRealCustomers);
    
    if (!hasRealOrderNumbers || !hasRealCustomers) {
      console.log('\n❌ ISSUE CONFIRMED: Still using fake/demo data');
      console.log('📋 Need to fix the data source to use actual Shopify order info');
    } else {
      console.log('\n🎉 SUCCESS: Real data is being used!');
    }
    
    return {
      success: true,
      hasRealOrders: hasRealOrderNumbers,
      hasRealCustomers: hasRealCustomers,
      usingRealData: data.metadata.usingRealData
    };
    
  } catch (error) {
    console.error('🔥 Verification failed:', error.message);
    return { success: false, error: error.message };
  }
}

verifyRealDataPattern().then(result => {
  console.log('\n🎯 Verification Results:');
  console.log('API Working:', result.success);
  
  if (result.success) {
    if (result.hasRealOrders && result.hasRealCustomers) {
      console.log('✅ PERFECT: Real order data is working correctly!');
    } else {
      console.log('❌ CONFIRMED: Still using fake data, need to fix data source');
      console.log('- Real order numbers:', result.hasRealOrders);
      console.log('- Real customer names:', result.hasRealCustomers);
      console.log('- API reports real data:', result.usingRealData);
    }
  }
  
  process.exit(0);
});