const ScraperService = require('./src/scraper');

const scraper = new ScraperService();
const url = 'https://www.toylaxy.com/th/product/1091520/product-1091520?page=1&sort=order-by-stock&category_id=137697';

console.log('Testing scraper with URL:', url);

scraper.checkAvailability(url)
  .then(result => {
    console.log('\n=== FINAL RESULT ===');
    console.log('Available:', result.available);
    console.log('Product Name:', result.productName);
    console.log('Error:', result.error);
    console.log('===================\n');
  })
  .catch(error => {
    console.error('Error:', error);
  });
