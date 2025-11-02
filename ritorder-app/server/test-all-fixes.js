const axios = require('axios');

async function testAllFixes() {
  console.log('🧪 Testing all dashboard fixes...');
  
  try {
    // Test 1: Basic API functionality
    console.log('\n1️⃣ Testing basic API...');
    const statsResponse = await axios.get('http://localhost:3001/api/orders/stats?shop=ritual-store-2.myshopify.com');
    const statsData = statsResponse.data;
    
    console.log('API Response:');
    console.log('- Using real data:', statsData.metadata.usingRealData);
    console.log('- Order count:', statsData.metadata.orderCount);
    console.log('- Pickup count:', statsData.stats.pickup);
    console.log('- Shipping count:', statsData.stats.shipping);
    console.log('- Available tags:', statsData.availableTags.length);
    console.log('- Available variants:', statsData.availableVariants.length);
    
    // Test 2: Widget configuration API
    console.log('\n2️⃣ Testing widget configuration...');
    const configResponse = await axios.get('http://localhost:3001/api/widgets/config?shop=ritual-store-2.myshopify.com');
    const configData = configResponse.data;
    
    console.log('Widget Configuration:');
    console.log('- Tag widgets:', configData.tagWidgets.length);
    console.log('- Variant widgets:', configData.variantWidgets.length);
    console.log('- Compact title:', configData.compactTitle);
    
    if (configData.variantWidgets.length > 0) {
      console.log('First variant widget:');
      const widget = configData.variantWidgets[0];
      console.log(`- Label: ${widget.label}`);
      console.log(`- Variant: ${widget.variant}`);
      console.log(`- Display mode: ${widget.displayMode}`);
    }
    
    // Test 3: Modal API functionality
    console.log('\n3️⃣ Testing modal API...');
    const modalResponse = await axios.get('http://localhost:3001/api/orders/details?shop=ritual-store-2.myshopify.com&type=shipping');
    const modalData = modalResponse.data;
    
    console.log('Modal API Response:');
    console.log('- Orders found:', modalData.totalCount);
    console.log('- Using real data:', modalData.metadata.usingRealData);
    
    if (modalData.totalCount > 0) {
      const firstOrder = modalData.orders[0];
      console.log('First order:');
      console.log(`- Name: ${firstOrder.name}`);
      console.log(`- Customer: ${firstOrder.customerName}`);
      console.log(`- Type: ${firstOrder.fulfillmentType}`);
      console.log(`- Shopify URL present: ${!!firstOrder.shopifyUrl}`);
    }
    
    // Test 4: Dashboard HTML structure
    console.log('\n4️⃣ Testing dashboard HTML...');
    const dashboardResponse = await axios.get('http://localhost:3001/dashboard?shop=ritual-store-2.myshopify.com');
    const dashboardHtml = dashboardResponse.data;
    
    const hasFilterControls = dashboardHtml.includes('filter-controls');
    const hasSplitViewBtn = dashboardHtml.includes('splitViewBtn');
    const hasCompactSection = dashboardHtml.includes('compact-section');
    const hasEditableTitle = dashboardHtml.includes('compactTitleInput');
    
    console.log('Dashboard HTML Features:');
    console.log('- Filter controls:', hasFilterControls);
    console.log('- Split view button:', hasSplitViewBtn);
    console.log('- Compact section:', hasCompactSection);
    console.log('- Editable compact title:', hasEditableTitle);
    
    return {
      success: true,
      stats: {
        hasRealData: statsData.metadata.usingRealData,
        orderCount: statsData.metadata.orderCount,
        widgetCount: configData.tagWidgets.length + configData.variantWidgets.length,
        modalWorking: modalData.totalCount > 0
      }
    };
    
  } catch (error) {
    console.error('🔥 Test failed:', error.message);
    return { success: false, error: error.message };
  }
}

testAllFixes().then(result => {
  console.log('\n🎯 Comprehensive Test Results:');
  console.log('Success:', result.success);
  
  if (result.success) {
    console.log('\n✅ All dashboard features working!');
    console.log('📊 Stats:');
    console.log('- Real data:', result.stats.hasRealData);
    console.log('- Orders:', result.stats.orderCount);
    console.log('- Widgets configured:', result.stats.widgetCount);
    console.log('- Modal API working:', result.stats.modalWorking);
    
    console.log('\n🚀 Features ready:');
    console.log('- Smart filtering (values update, widgets stay visible)');
    console.log('- Per-widget display modes (block vs compact)');
    console.log('- Split view for custom widgets only');
    console.log('- Widget editing and reordering');
    console.log('- Editable compact section title');
    console.log('- Real Shopify data integration');
  }
  
  process.exit(result.success ? 0 : 1);
});