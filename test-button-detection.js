const axios = require('axios');
const cheerio = require('cheerio');

async function testButtonDetection() {
  const url = 'https://www.toylaxy.com/th/product/1227227/product-1227227?page=1&sort=order-by-stock&category_id=137697';
  
  const response = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  
  const $ = cheerio.load(response.data);
  
  console.log('=== Button Detection Test ===\n');
  
  // Check all buttons
  console.log('All buttons on page:');
  $('button').each((i, el) => {
    const text = $(el).text().trim();
    if (text) {
      console.log(`  ${i + 1}. "${text}"`);
    }
  });
  
  console.log('\n=== Checking for specific Thai text ===');
  console.log('Contains "เพิ่มสินค้าลงตะกร้า":', $('button:contains("เพิ่มสินค้าลงตะกร้า")').length > 0);
  console.log('Contains "ตะกร้า":', $('button:contains("ตะกร้า")').length > 0);
  console.log('Contains "แจ้งเตือน":', $('button:contains("แจ้งเตือน")').length > 0);
  
  console.log('\n=== Raw page text search ===');
  const pageText = $('body').text();
  console.log('Page contains "เพิ่มสินค้าลงตะกร้า":', pageText.includes('เพิ่มสินค้าลงตะกร้า'));
  console.log('Page contains "แจ้งเตือน":', pageText.includes('แจ้งเตือน'));
}

testButtonDetection().catch(console.error);
