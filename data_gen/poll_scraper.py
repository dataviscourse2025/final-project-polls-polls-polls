import numpy as np
import pandas as pd
import ssl
import urllib3
import certifi
import os
import requests
import time
from bs4 import BeautifulSoup
from pprint import pprint

# Set SSL certificate file to use certifi's bundle
os.environ['SSL_CERT_FILE'] = certifi.where()
os.environ['REQUESTS_CA_BUNDLE'] = certifi.where()

def try_multiple_strategies():
    """Try multiple strategies to get polling data"""
    
    # Strategy 1: Try different RCP endpoints
    rcp_urls = [
        "https://www.realclearpolitics.com/epolls/2024/president/us/general_election_trump_vs_harris-7843.html",
        "https://www.realclearpolitics.com/epolls/latest_polls/",
        "https://www.realclearpolitics.com/epolls/latest_polls/president/",
    ]
    
    # Create session with rotating user agents
    user_agents = [
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15'
    ]
    
    for i, url in enumerate(rcp_urls):
        session = requests.Session()
        session.headers.update({
            'User-Agent': user_agents[i % len(user_agents)],
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate, br',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'none',
            'Cache-Control': 'max-age=0'
        })
        
        try:
            print(f"Trying URL {i+1}: {url}")
            time.sleep(2)  # Rate limiting
            
            response = session.get(url, timeout=30)
            print(f"Status code: {response.status_code}")
            
            if response.status_code == 200:
                print("Success! Parsing content...")
                soup = BeautifulSoup(response.content, 'html.parser')
                
                # Look for poll data
                tables = soup.find_all('table', class_=['data', 'polling-data', 'race-table'])
                if not tables:
                    tables = soup.find_all('table')
                
                print(f"Found {len(tables)} tables")
                
                # Try to extract meaningful data
                poll_data = []
                for j, table in enumerate(tables[:5]):  # Check first 5 tables
                    rows = table.find_all('tr')
                    if len(rows) > 1:
                        print(f"Table {j+1} has {len(rows)} rows")
                        headers = [th.get_text(strip=True) for th in rows[0].find_all(['th', 'td'])]
                        print(f"Headers: {headers}")
                        
                        for row in rows[1:min(6, len(rows))]:  # Sample first 5 data rows
                            cells = row.find_all(['td', 'th'])
                            if cells:
                                row_data = [cell.get_text(strip=True) for cell in cells]
                                poll_data.append(row_data)
                                print(f"Row data: {row_data}")
                
                if poll_data:
                    return poll_data
                    
        except Exception as e:
            print(f"Error with URL {url}: {e}")
            continue
    
    # Strategy 2: Try using rcp library with different parameters
    print("\nTrying rcp library with different parameters...")
    try:
        from rcp import get_polls, get_poll_data
        
        # Try different parameter combinations
        param_combinations = [
            {"candidate": "Harris"},
            {"candidate": "Trump"},
            {"pollster": "CNN"},
            {"pollster": "ABC"},
            {},  # No filters
        ]
        
        for params in param_combinations:
            try:
                print(f"Trying rcp with params: {params}")
                polls = get_polls(**params)
                if polls:
                    print(f"Found {len(polls)} polls with params {params}")
                    return polls[:5]  # Return first 5 polls
            except Exception as e:
                print(f"Error with params {params}: {e}")
                continue
                
    except Exception as e:
        print(f"Error importing or using rcp library: {e}")
    
    return None

def create_sample_data():
    """Create sample polling data for development"""
    print("Creating sample polling data for development...")
    
    sample_data = [
        ['CNN', '10/1/2024', 'Harris', '48%', 'Trump', '47%', '+1'],
        ['Fox News', '9/30/2024', 'Harris', '47%', 'Trump', '49%', '-2'],
        ['ABC/WaPo', '9/29/2024', 'Harris', '50%', 'Trump', '46%', '+4'],
        ['NBC', '9/28/2024', 'Harris', '49%', 'Trump', '48%', '+1'],
        ['Quinnipiac', '9/27/2024', 'Harris', '47%', 'Trump', '47%', 'Tie'],
    ]
    
    df = pd.DataFrame(sample_data, columns=['Pollster', 'Date', 'Candidate1', 'Pct1', 'Candidate2', 'Pct2', 'Margin'])
    return df

# Main execution
print("Starting poll data collection...")

poll_data = try_multiple_strategies()

if poll_data:
    print(f"\nSuccessfully collected {len(poll_data)} poll records!")
    
    # Convert to DataFrame for analysis
    df = pd.DataFrame(poll_data)
    print("\nFirst few rows of data:")
    print(df.head())
    
    # Save to CSV
    output_file = '/Users/joshgreenbaum/final-project-polls-polls-polls/data_gen/poll_data.csv'
    df.to_csv(output_file, index=False)
    print(f"\nData saved to: {output_file}")
    
else:
    print("\nCould not retrieve live polling data. Creating sample dataset...")
    df = create_sample_data()
    
    print("\nSample polling data:")
    print(df)
    
    # Save sample data
    output_file = '/Users/joshgreenbaum/final-project-polls-polls-polls/data_gen/sample_poll_data.csv'
    df.to_csv(output_file, index=False)
    print(f"\nSample data saved to: {output_file}")

print("\nScript completed!")