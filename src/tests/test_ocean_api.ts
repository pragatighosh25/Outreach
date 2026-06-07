import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.OCEAN_API_KEY;

async function test() {
  console.log('Ocean API Key:', apiKey ? apiKey.substring(0, 10) + '...' : 'undefined');
  if (!apiKey) return;

  for (let i = 1; i <= 5; i++) {
    console.log(`\nRun ${i}:`);
    try {
      const response = await axios.post(
        'https://api.ocean.io/v3/search/companies',
        {
          size: 5,
          fields: ['name', 'domain'],
          companiesFilters: {
            lookalikeDomains: ['linkedin.com']
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Api-Token': apiKey
          },
          timeout: 10000
        }
      );
      console.log(`✅ Success: status=${response.status}, companies count=${response.data?.companies?.length || 0}`);
      console.log('Data:', JSON.stringify(response.data));
    } catch (error: any) {
      console.error(`❌ Failed: status=${error.response?.status}`);
      console.error('Error message:', error.message);
      console.error('Error response data:', error.response?.data);
      console.error('Full Error object keys:', Object.keys(error));
    }
    // sleep for 1 second between requests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

test();
