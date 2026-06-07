import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.PROSPEO_API_KEY;
const domain = 'yandex.com';

async function testSearch() {
  console.log('Waiting 5 seconds to bypass rate limit completely...');
  await new Promise(resolve => setTimeout(resolve, 5000));

  const url = 'https://api.prospeo.io/search-person';
  const payload = {
    page: 1,
    filters: {
      company: {
        websites: {
          include: [domain]
        }
      }
    }
  };

  console.log(`Testing search-person with payload: ${JSON.stringify(payload)}`);
  try {
    const response = await axios.post(
      url,
      payload,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-KEY': apiKey
        },
        timeout: 10000
      }
    );
    console.log(`✅ Success! Status: ${response.status}`);
    console.log('Full response body keys:', Object.keys(response.data));
    const results = response.data?.results || [];
    console.log(`Total results in response: ${results.length}`);
    results.forEach((r: any, idx: number) => {
      console.log(`[${idx}] Name: ${r.person?.full_name}, Title: ${r.person?.current_job_title || r.person?.title}, Company Domain: ${r.company?.domain}, Company Website: ${r.company?.website}`);
    });
  } catch (err: any) {
    console.log(`❌ Failed. Status: ${err.response?.status || err.message}`);
    if (err.response?.data) {
      console.log('Response data:', JSON.stringify(err.response.data));
    }
  }
}

testSearch();
