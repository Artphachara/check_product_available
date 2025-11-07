const axios = require('axios');
const cheerio = require('cheerio');

/**
 * ScraperService handles fetching and parsing product pages
 * to determine availability status
 */
class ScraperService {
  constructor() {
    // Configure axios with User-Agent to avoid blocking
    this.axiosInstance = axios.create({
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 10000 // 10 second timeout
    });
  }

  /**
   * Validates that a URL belongs to the toylaxy.com domain
   * @param {string} url - The URL to validate
   * @returns {boolean} - True if URL is valid toylaxy.com domain
   */
  validateUrl(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname === 'toylaxy.com' || urlObj.hostname === 'www.toylaxy.com';
    } catch (error) {
      return false;
    }
  }

  /**
   * Checks product availability by fetching and parsing the product page
   * @param {string} url - The product URL to check
   * @returns {Promise<{available: boolean, productName: string, error?: string}>}
   */
  async checkAvailability(url) {
    try {
      // Validate URL first
      if (!this.validateUrl(url)) {
        return {
          available: false,
          productName: 'Unknown',
          error: 'Invalid URL: must be from toylaxy.com domain'
        };
      }

      // Fetch the product page HTML
      const response = await this.axiosInstance.get(url);
      const html = response.data;

      // Parse HTML with Cheerio
      const $ = cheerio.load(html);

      // Extract product name
      const productName = this._extractProductName($);

      // Detect availability status
      const available = this._detectAvailability($);

      return {
        available,
        productName
      };

    } catch (error) {
      // Handle network failures and other errors
      if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        return {
          available: false,
          productName: 'Unknown',
          error: 'Network error: Unable to reach server'
        };
      }

      if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
        return {
          available: false,
          productName: 'Unknown',
          error: 'Request timeout'
        };
      }

      if (error.response) {
        return {
          available: false,
          productName: 'Unknown',
          error: `HTTP error: ${error.response.status}`
        };
      }

      return {
        available: false,
        productName: 'Unknown',
        error: `Error: ${error.message}`
      };
    }
  }

  /**
   * Extracts product name from the parsed HTML
   * @param {CheerioAPI} $ - Cheerio instance with loaded HTML
   * @returns {string} - Product name or 'Unknown Product'
   * @private
   */
  _extractProductName($) {
    try {
      // Try common selectors for product names
      let productName = 
        $('h1.product-title').text().trim() ||
        $('h1.product-name').text().trim() ||
        $('.product-title').first().text().trim() ||
        $('h1').first().text().trim() ||
        $('title').text().trim();

      // Clean up the product name
      if (productName) {
        // Remove common suffixes from title tags
        productName = productName.replace(/\s*[-|]\s*Toylaxy.*$/i, '').trim();
        return productName || 'Unknown Product';
      }

      return 'Unknown Product';
    } catch (error) {
      return 'Unknown Product';
    }
  }

  /**
   * Detects product availability from the parsed HTML
   * @param {CheerioAPI} $ - Cheerio instance with loaded HTML
   * @returns {boolean} - True if product is available
   * @private
   */
  _detectAvailability($) {
    try {
      console.log('=== Availability Detection Debug ===');
      
      // PRIORITY 1: Check Open Graph meta tags (most reliable for JS-rendered sites)
      const ogAvailability = $('meta[property="og:product:availability"]').attr('content');
      if (ogAvailability) {
        const isAvailable = ogAvailability.toLowerCase().includes('in stock') || 
                           ogAvailability.toLowerCase().includes('instock') ||
                           ogAvailability.toLowerCase().includes('available');
        console.log(`✓ Found OG meta tag: "${ogAvailability}" - ${isAvailable ? 'AVAILABLE' : 'SOLD OUT'}`);
        console.log(`=== Returning: ${isAvailable ? 'AVAILABLE' : 'OUT OF STOCK'} ===\n`);
        return isAvailable;
      }

      // PRIORITY 2: Check for actual "Add to Cart" button elements
      const addToCartButton = 
        $('button:contains("Add to Cart")').length > 0 ||
        $('button:contains("Buy Now")').length > 0 ||
        $('button:contains("หยิบใส่ตะกร้า")').length > 0 ||
        $('button:contains("เพิ่มสินค้าลงตะกร้า")').length > 0 ||
        $('button:contains("ซื้อเลย")').length > 0 ||
        $('button:contains("สั่งซื้อ")').length > 0 ||
        $('button.add-to-cart').length > 0 ||
        $('button[name="add"]').length > 0 ||
        $('input[type="submit"][value*="Add"]').length > 0;

      if (addToCartButton) {
        console.log('✓ Found add to cart button - AVAILABLE');
        console.log('=== Returning: AVAILABLE ===\n');
        return true;
      }

      // PRIORITY 3: Check page text for availability indicators
      const pageTextRaw = $('body').text().replace(/\s+/g, ' ').trim();
      const pageTextLower = pageTextRaw.toLowerCase();

      const availableIndicators = [
        { text: 'add to cart', caseSensitive: false },
        { text: 'add to bag', caseSensitive: false },
        { text: 'in stock', caseSensitive: false }
      ];

      for (const indicator of availableIndicators) {
        const searchText = indicator.caseSensitive ? pageTextRaw : pageTextLower;
        const searchTerm = indicator.caseSensitive ? indicator.text : indicator.text.toLowerCase();
        if (searchText.includes(searchTerm)) {
          console.log(`✓ Found available indicator: "${indicator.text}" - AVAILABLE`);
          console.log('=== Returning: AVAILABLE ===\n');
          return true;
        }
      }

      // PRIORITY 4: Check for out-of-stock indicators
      const outOfStockIndicators = [
        { text: 'out of stock', caseSensitive: false },
        { text: 'sold out', caseSensitive: false },
        { text: 'unavailable', caseSensitive: false },
        { text: 'not available', caseSensitive: false },
        { text: 'currently unavailable', caseSensitive: false },
        { text: 'out-of-stock', caseSensitive: false },
        { text: 'soldout', caseSensitive: false },
        { text: '(sold out)', caseSensitive: false },
        { text: 'หมด', caseSensitive: true }, // Thai: out of stock
        { text: 'สินค้าหมด', caseSensitive: true }, // Thai: product out of stock
        { text: 'แจ้งเตือนเมื่อสินค้ามา', caseSensitive: true }, // Thai: notify when product arrives
        { text: 'แจ้งเตือนเมื่อสินค้าเข้า', caseSensitive: true }, // Thai: notify when product arrives
        { text: 'แจ้งเตือน', caseSensitive: true }, // Thai: notify
        { text: 'notify when available', caseSensitive: false },
        { text: 'notify me', caseSensitive: false },
        { text: 'back in stock', caseSensitive: false }
      ];

      for (const indicator of outOfStockIndicators) {
        const searchText = indicator.caseSensitive ? pageTextRaw : pageTextLower;
        const searchTerm = indicator.caseSensitive ? indicator.text : indicator.text.toLowerCase();
        if (searchText.includes(searchTerm)) {
          console.log(`✗ Found out-of-stock indicator: "${indicator.text}" - SOLD OUT`);
          console.log('=== Returning: OUT OF STOCK ===\n');
          return false;
        }
      }

      // If we can't determine, default to false (out of stock)
      console.log('? No clear indicators found - defaulting to OUT OF STOCK');
      console.log('=== Returning: OUT OF STOCK ===\n');
      return false;

    } catch (error) {
      // If parsing fails, return false
      console.error('Error in _detectAvailability:', error);
      return false;
    }
  }
}

module.exports = ScraperService;
