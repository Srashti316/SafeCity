import requests
import json

# Test different Chicago API endpoints
endpoints = [
    'https://data.cityofchicago.org/api/views/ijzp-q8t2/rows.json?accessType=DOWNLOAD',
    'https://data.cityofchicago.org/resource/ijzp-q8t2.json',
    'https://data.cityofchicago.org/api/3/action/datastore_search?resource_id=ijzp-q8t2',
]

for endpoint in endpoints:
    print(f"\n{'='*60}")
    print(f"Testing: {endpoint[:50]}...")
    try:
        response = requests.get(endpoint, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"Type: {type(data).__name__}")
            if isinstance(data, dict):
                print(f"Keys: {list(data.keys())}")
                if 'data' in data:
                    print(f"Records: {len(data.get('data', []))}")
                    if data['data']:
                        print(f"First record: {json.dumps(data['data'][0], indent=2)[:300]}")
            elif isinstance(data, list):
                print(f"Records: {len(data)}")
                if data:
                    print(f"First record keys: {list(data[0].keys())}")
        else:
            print(f"Error response: {response.text[:200]}")
            
    except requests.Timeout:
        print("Timeout - endpoint too slow")
    except Exception as e:
        print(f"Error: {type(e).__name__}: {str(e)[:100]}")

print("\n" + "="*60)
print("Testing with headers...")
headers = {'User-Agent': 'SafeCity-App/1.0'}
response = requests.get('https://data.cityofchicago.org/resource/ijzp-q8t2.json?$limit=10', 
                       headers=headers, timeout=10)
print(f"Status: {response.status_code}")
print(f"Response: {response.text[:300]}")
