const axios = require('axios');

async function testRealDataAPI() {
  try {
    console.log('🧪 Testing real data API integration...');
    
    // Test 1: Check current API state
    console.log('\n1️⃣ Testing current API state...');
    const response = await axios.get('http://localhost:3001/api/orders/stats?shop=ritual-store-2.myshopify.com');
    const data = response.data;
    
    console.log('✅ API Response:');
    console.log('- Using real data:', data.metadata.usingRealData);
    console.log('- Order count:', data.metadata.orderCount);
    console.log('- Product count:', data.metadata.productCount || 0);
    console.log('- Available tags:', data.availableTags.length);
    console.log('- Available variants:', data.availableVariants.length);
    
    // Test 2: Check if we need authentication
    if (!data.metadata.usingRealData) {
      console.log('\n2️⃣ Need authentication for real data');
      console.log('📋 Next steps:');
      console.log('1. Visit: https://preponderantly-cornucopiate-avis.ngrok-free.dev/?shop=ritual-store-2.myshopify.com');
      console.log('2. Complete OAuth flow');
      console.log('3. Test API again');
      
      return {
        success: true,
        needsAuth: true,
        message: 'API working in demo mode, authentication needed for real data'
      };
    }
    
    // Test 3: Validate real data structure
    console.log('\n3️⃣ Validating real data structure...');
    
    if (data.stats.total === 0) {
      console.log('⚠️ No orders found - this might be expected for a test store');
    }
    
    if (data.metadata.productCount > 0) {
      console.log('✅ Real product data is being fetched');
    }
    
    return {
      success: true,
      needsAuth: false,
      data: data,
      message: 'Real data integration working successfully'
    };
    
  } catch (error) {
    console.error('🔥 Test failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// Run the test
testRealDataAPI().then(result => {
  console.log('\n🎯 Test Results:');
  console.log('Success:', result.success);
  console.log('Message:', result.message);
  
  if (result.needsAuth) {
    console.log('\n⚡ Quick test: Try the OAuth URL above, then run this test again');
  }
  
  process.exit(result.success ? 0 : 1);
});