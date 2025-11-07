const axios = require('axios');
const cheerio = require('cheerio');

async function analyzeHTML() {
  const url = 'https://www.toylaxy.com/th/product/1227227/product-1227227?page=1&sort=order-by-stock&category_id=137697';
  
  const response = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  
  const $ = cheerio.load(response.data);
  
  console.log('=== Analyzing HTML Structure ===\n');
  
  // Check for JSON-LD structured data
  console.log('1. JSON-LD Data:');
  $('script[type="application/ld+json"]').each((i, el) => {
    try {
      const data = JSON.parse($(el).html());
      if (data.offers || data['@type'] === 'Product') {
        console.log(JSON.stringify(data, null, 2));
      }
    } catch (e) {}
  });
  
  // Check meta tags
  console.log('\n2. Relevant Meta Tags:');
  $('meta[property^="og:"], meta[property^="product:"]').each((i, el) => {
    console.log(`  ${$(el).attr('property')}: ${$(el).attr('content')}`);
  });
  
  // Check for data attributes
  console.log('\n3. Elements with data-* attributes:');
  $('[data-product], [data-available], [data-stock], [data-status]').each((i, el) => {
    const attrs = el.attribs;
    console.log(`  Tag: ${el.name}`, attrs);
  });
  
  // Check for specific divs/sections
  console.log('\n4. Product info sections:');
  $('.product-info, .product-details, .availability, .stock-status, [class*="stock"], [class*="available"]').each((i, el) => {
    console.log(`  Class: ${$(el).attr('class')}`);
    console.log(`  Text: ${$(el).text().trim().substring(0, 100)}`);
  });
  
  // Look for any inline scripts with product data
  console.log('\n5. Inline scripts (first 500 chars):');
  $('script:not([src])').each((i, el) => {
    const content = $(el).html();
    if (content && (content.includes('product') || content.includes('stock') || content.includes('available'))) {
      console.log(`\n  Script ${i + 1}:`);
      console.log(content.substring(0, 500));
    }
  });
}

analyzeHTML().catch(console.error);
