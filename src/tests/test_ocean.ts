import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.OCEAN_API_KEY;
console.log('API Key loaded:', apiKey ? `${apiKey.substring(0, 8)}...` : 'None');

const endpoints = [
  'https://api.ocean.io/v3/search/companiesDynamic',
  'https://api.ocean.io/v3/search/companies',
  'https://api.ocean.io/v2/search/companiesDynamic',
  'https://api.ocean.io/v2/search/companies',
  'https://api.ocean.io/v2/companies/search',
];

async function testEndpoints() {
  const seedDomain = 'zuddl.com';
  
  for (const url of endpoints) {
    console.log(`\nTesting: ${url}`);
    try {
      const body = {
        size: 3,
        fields: ['name', 'domain'],
        companiesFilters: {
          lookalikeDomains: [seedDomain]
        }
      };

      const response = await axios.post(url, body, {
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Token': apiKey
        },
        timeout: 5000
      });

      console.log(`✅ Success for ${url}! Status: ${response.status}`);
      console.log('Sample Results:', JSON.stringify(response.data?.results || response.data?.data?.results || response.data, null, 2));
      return; // Stop on first success
    } catch (err: any) {
      console.log(`❌ Failed: ${url}. Status: ${err.response?.status || err.message}`);
      if (err.response?.data) {
        console.log('Response data:', JSON.stringify(err.response.data));
      }
    }
  }
}

testEndpoints();
