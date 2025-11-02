const axios = require('axios');

async function testOrderAccess() {
  console.log('🧪 Testing order access approaches...');
  
  // Get access token first
  console.log('\n1️⃣ Getting access token...');
  const statsResponse = await axios.get('http://localhost:3001/api/orders/stats?shop=ritual-store-2.myshopify.com');
  
  if (!statsResponse.data.metadata.usingRealData) {
    console.log('❌ No access token available');
    console.log('📋 Need to complete OAuth first: https://preponderantly-cornucopiate-avis.ngrok-free.dev/?shop=ritual-store-2.myshopify.com');
    return { success: false, needsAuth: true };
  }
  
  console.log('✅ Access token available, testing APIs...');
  return { success: true, needsAuth: false };
}

testOrderAccess().then(result => {
  if (result.needsAuth) {
    console.log('\n🔄 Complete OAuth first, then run this test again');
  }
  process.exit(0);
});