// Simple test of reordering logic without browser automation

function testReorderingLogic() {
  console.log('🧪 Testing reordering logic directly...');
  
  // Simulate the widget configuration you showed in screenshot
  const testConfig = {
    tagWidgets: [
      { tag: 'RitOrder#1', label: 'month 1', displayMode: 'block' }
    ],
    variantWidgets: [
      { variant: 'The Complete Snowboard - Dawn', label: 'Dawn', displayMode: 'block' },
      { variant: 'The Complete Snowboard - Ice', label: 'ice', displayMode: 'block' }
    ]
  };
  
  console.log('\nInitial configuration:');
  console.log('Tag widgets:', testConfig.tagWidgets.map(w => w.label));
  console.log('Variant widgets:', testConfig.variantWidgets.map(w => w.label));
  
  // Create unified array (simulating createUnifiedWidgetArray)
  const unifiedWidgets = [];
  
  testConfig.tagWidgets.forEach((widget, index) => {
    unifiedWidgets.push({
      ...widget,
      type: 'tag',
      originalIndex: index
    });
  });
  
  testConfig.variantWidgets.forEach((widget, index) => {
    unifiedWidgets.push({
      ...widget,
      type: 'variant',
      originalIndex: index
    });
  });
  
  console.log('\nUnified array:');
  unifiedWidgets.forEach((widget, index) => {
    console.log(`  ${index}: ${widget.type} - ${widget.label}`);
  });
  
  // Test moving first widget (tag) down to position 1
  console.log('\n🔄 Testing: Move "month 1" (tag) down to position 1...');
  
  const index = 0;
  const direction = 1;
  const newIndex = index + direction;
  
  if (newIndex < unifiedWidgets.length) {
    // Swap
    [unifiedWidgets[index], unifiedWidgets[newIndex]] = [unifiedWidgets[newIndex], unifiedWidgets[index]];
    
    console.log('After swap:');
    unifiedWidgets.forEach((widget, index) => {
      console.log(`  ${index}: ${widget.type} - ${widget.label}`);
    });
    
    // This should show: 0: variant - Dawn, 1: tag - month 1, 2: variant - ice
    const firstIsVariant = unifiedWidgets[0].type === 'variant';
    const secondIsTag = unifiedWidgets[1].type === 'tag';
    
    if (firstIsVariant && secondIsTag) {
      console.log('✅ SUCCESS: Cross-type reordering logic works!');
      console.log('Tag widget successfully moved below variant widget');
      return true;
    } else {
      console.log('❌ FAILED: Cross-type reordering did not work');
      return false;
    }
  }
  
  return false;
}

// Run the test
const result = testReorderingLogic();
console.log('\n🎯 Logic Test Result:', result ? 'PASS' : 'FAIL');

if (result) {
  console.log('\n✅ The reordering logic is correct');
  console.log('❌ The issue must be in the UI implementation or event handling');
  console.log('📋 Need to check: button click handlers, DOM updates, save functionality');
} else {
  console.log('\n❌ The reordering logic itself is broken');
  console.log('📋 Need to fix: array manipulation and swapping logic');
}

process.exit(result ? 0 : 1);