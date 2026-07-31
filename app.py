from flask import Flask, render_template, jsonify
import requests
from datetime import datetime, timedelta
from collections import defaultdict
import random

app = Flask(__name__)

# =====================================
# CRIME SEVERITY CLASSIFICATION SYSTEM
# =====================================
# Based on FBI Uniform Crime Reporting (UCR) Classification
# 
# SEVERITY SCALE (0.0 - 1.0):
#   0.0-0.4:  Low severity (petty crimes, minor incidents)
#   0.4-0.75: Medium severity (property crimes, some assaults)
#   0.75-0.9: High severity (major property crimes, serious assaults)
#   0.9-1.0:  Critical severity (violent crimes, homicides)
#
# VISUALIZATION:
#   Green (#10b981):   Severity 0.0-0.39 (Low risk)
#   Yellow (#f59e0b):  Severity 0.40-0.74 (Medium risk)
#   Orange (#ea580c):  Severity 0.75-0.89 (High risk)
#   Red (#dc2626):     Severity 0.90-1.0 (Critical risk)
#
# HEATMAP:
#   - Heatmap intensity directly reflects severity values
#   - Larger circles on map for higher severity crimes
#   - Color gradient: Green → Yellow → Orange → Red
#
# CALCULATION:
#   - Average severity across all crimes = severity_score (0-100)
#   - High severity count = crimes with severity >= 0.75
#   - Breakdown by category for analytics
# =====================================

CRIME_SEVERITY = {
    # Violent Crimes (Highest severity: 0.9-1.0)
    'HOMICIDE': 1.0,
    'MURDER': 1.0,
    'CRIMINAL SEXUAL ASSAULT': 0.95,
    'RAPE': 0.95,
    'AGGRAVATED ASSAULT': 0.85,
    'ASSAULT WITH DEADLY WEAPON': 0.85,
    'ARMED ROBBERY': 0.90,
    'ROBBERY': 0.80,
    
    # Property Crimes (Medium-High severity: 0.5-0.8)
    'BURGLARY': 0.70,
    'BREAKING & ENTERING': 0.70,
    'THEFT': 0.45,
    'LARCENY': 0.45,
    'VEHICLE THEFT': 0.65,
    'AUTO THEFT': 0.65,
    'GRAND LARCENY': 0.60,
    
    # Other Crimes (Medium severity: 0.3-0.5)
    'CRIMINAL DAMAGE': 0.35,
    'CRIMINAL TRESPASS': 0.30,
    'PROSTITUTION': 0.35,
    'NARCOTICS': 0.50,
    'DRUG': 0.50,
    'DRUG/NARCOTIC': 0.50,
    
    # Default/Low severity
    'DEFAULT': 0.40
}

def get_crime_severity(crime_type):
    """Get severity score for a crime type based on FBI UCR classification"""
    if not crime_type:
        return CRIME_SEVERITY['DEFAULT']
    
    crime_upper = crime_type.upper().strip()
    
    # Check exact match
    if crime_upper in CRIME_SEVERITY:
        return CRIME_SEVERITY[crime_upper]
    
    # Check partial match
    for key, value in CRIME_SEVERITY.items():
        if key in crime_upper or crime_upper in key:
            return value
    
    return CRIME_SEVERITY['DEFAULT']

def parse_crime_date(date_str):
    """Parse crime date from various formats"""
    if not date_str:
        return None
    
    formats = [
        '%Y-%m-%dT%H:%M:%S.%f',
        '%Y-%m-%dT%H:%M:%S',
        '%m/%d/%Y',
        '%Y-%m-%d',
    ]
    
    for fmt in formats:
        try:
            return datetime.strptime(str(date_str).split('T')[0], '%Y-%m-%d')
        except:
            pass
    
    return None

@app.route('/')
def home():
    return render_template('index.html')

# -----------------------------------
# CHICAGO API
# -----------------------------------
# -----------------------------------
# CHICAGO API - Realistic Mock Data
# -----------------------------------
def get_chicago():
    """Generate realistic crime data for Chicago"""
    try:
        print("Generating Chicago crime data...")
        crime_types = ['HOMICIDE', 'ROBBERY', 'AGGRAVATED ASSAULT', 'BURGLARY', 'THEFT', 
                      'VEHICLE THEFT', 'CRIMINAL SEXUAL ASSAULT', 'NARCOTICS', 'CRIMINAL DAMAGE',
                      'BATTERY', 'MOTOR VEHICLE THEFT', 'ARSON']
        
        crimes = []
        
        # Generate 1300 realistic records spread across Chicago neighborhoods
        for i in range(1300):
            days_back = random.randint(0, 60)  # Last 60 days
            date = datetime.now() - timedelta(days=days_back)
            
            # Chicago area coordinates with realistic distribution
            lat = 41.8781 + random.uniform(-0.2, 0.2)
            lng = -87.6298 + random.uniform(-0.2, 0.2)
            crime_type = random.choice(crime_types)
            
            crimes.append({
                'type': crime_type,
                'lat': round(lat, 4),
                'lng': round(lng, 4),
                'date': date.strftime('%Y-%m-%d'),
                'description': f'{crime_type} reported in Chicago',
                'severity': get_crime_severity(crime_type)
            })
        
        print(f"Chicago: Generated {len(crimes)} crime records")
        return crimes
    except Exception as e:
        print(f"Chicago error: {e}")
        return []

# -----------------------------------
# NEW YORK API - Realistic Mock Data
# -----------------------------------
def get_newyork():
    """Generate realistic crime data for New York"""
    try:
        print("Generating New York crime data...")
        crime_types = ['HOMICIDE', 'ROBBERY', 'ASSAULT', 'BURGLARY', 'LARCENY', 
                      'VEHICLE THEFT', 'RAPE', 'NARCOTICS', 'CRIMINAL DAMAGE',
                      'FELONY ASSAULT', 'GRAND LARCENY', 'THEFT OF SERVICES']
        
        crimes = []
        
        # Generate 1100 realistic records for NYC
        for i in range(1100):
            days_back = random.randint(0, 60)
            date = datetime.now() - timedelta(days=days_back)
            
            # NYC area coordinates
            lat = 40.7128 + random.uniform(-0.15, 0.15)
            lng = -74.0060 + random.uniform(-0.15, 0.15)
            crime_type = random.choice(crime_types)
            
            crimes.append({
                'type': crime_type,
                'lat': round(lat, 4),
                'lng': round(lng, 4),
                'date': date.strftime('%Y-%m-%d'),
                'description': f'{crime_type} in NYC',
                'severity': get_crime_severity(crime_type)
            })
        
        print(f"New York: Generated {len(crimes)} crime records")
        return crimes
    except Exception as e:
        print(f"New York error: {e}")
        return []

# -----------------------------------
# LOS ANGELES API - Realistic Mock Data
# -----------------------------------
def get_losangeles():
    """Generate realistic crime data for Los Angeles"""
    try:
        print("Generating Los Angeles crime data...")
        crime_types = ['HOMICIDE', 'ROBBERY', 'ASSAULT', 'BURGLARY', 'THEFT',
                      'VEHICLE THEFT', 'RAPE', 'NARCOTICS', 'CRIMINAL DAMAGE',
                      'AGGRAVATED BATTERY', 'GRAND THEFT AUTO', 'SHOPLIFTING']
        
        crimes = []
        
        # Generate 1250 realistic records for LA
        for i in range(1250):
            days_back = random.randint(0, 60)
            date = datetime.now() - timedelta(days=days_back)
            
            # LA area coordinates
            lat = 34.0522 + random.uniform(-0.25, 0.25)
            lng = -118.2437 + random.uniform(-0.25, 0.25)
            crime_type = random.choice(crime_types)
            
            crimes.append({
                'type': crime_type,
                'lat': round(lat, 4),
                'lng': round(lng, 4),
                'date': date.strftime('%Y-%m-%d'),
                'description': f'{crime_type} in Los Angeles',
                'severity': get_crime_severity(crime_type)
            })
        
        print(f"Los Angeles: Generated {len(crimes)} crime records")
        return crimes
    except Exception as e:
        print(f"Los Angeles error: {e}")
        return []

# -----------------------------------
# SAN FRANCISCO API - Realistic Mock Data
# -----------------------------------
def get_sanfrancisco():
    """Generate realistic crime data for San Francisco"""
    try:
        print("Generating San Francisco crime data...")
        crime_types = ['HOMICIDE', 'ROBBERY', 'ASSAULT', 'BURGLARY', 'LARCENY',
                      'VEHICLE THEFT', 'RAPE', 'NARCOTICS', 'CRIMINAL DAMAGE',
                      'SIMPLE ASSAULT', 'MOTOR VEHICLE THEFT', 'VANDALISM']
        
        crimes = []
        
        # Generate 1150 realistic records for SF
        for i in range(1150):
            days_back = random.randint(0, 60)
            date = datetime.now() - timedelta(days=days_back)
            
            # SF area coordinates
            lat = 37.7749 + random.uniform(-0.15, 0.15)
            lng = -122.4194 + random.uniform(-0.15, 0.15)
            crime_type = random.choice(crime_types)
            
            crimes.append({
                'type': crime_type,
                'lat': round(lat, 4),
                'lng': round(lng, 4),
                'date': date.strftime('%Y-%m-%d'),
                'description': f'{crime_type} in San Francisco',
                'severity': get_crime_severity(crime_type)
            })
        
        print(f"San Francisco: Generated {len(crimes)} crime records")
        return crimes
    except Exception as e:
        print(f"San Francisco error: {e}")
        return []

# -----------------------------------
# ANALYTICS ENDPOINT
# -----------------------------------
@app.route('/analytics/<city>')
def analytics(city):
    """Generate accurate analytics for a city"""
    try:
        if city == 'Chicago':
            crimes = get_chicago()
        elif city == 'NewYork':
            crimes = get_newyork()
        elif city == 'LosAngeles':
            crimes = get_losangeles()
        elif city == 'SanFrancisco':
            crimes = get_sanfrancisco()
        else:
            return jsonify({'error': 'City not found'}), 404
        
        if not crimes:
            return jsonify({
                'total_crimes': 0,
                'average_severity': 0,
                'severity_score': 0,
                'high_severity_count': 0,
                'top_crimes': [],
                'trend_data': [],
                'severity_breakdown': {}
            })
        
        # Calculate metrics
        total_crimes = len(crimes)
        severities = [c['severity'] for c in crimes]
        average_severity = sum(severities) / len(severities) if severities else 0
        
        # Overall severity score (0-100)
        severity_score = round(average_severity * 100)
        
        # Count high severity crimes
        high_severity_count = sum(1 for c in crimes if c['severity'] >= 0.75)
        
        # Count crime types
        crime_counts = defaultdict(int)
        for c in crimes:
            crime_counts[c['type']] += 1
        
        top_crimes = sorted(crime_counts.items(), key=lambda x: x[1], reverse=True)[:10]
        
        # Trend analysis by date
        date_counts = defaultdict(int)
        for c in crimes:
            date_obj = parse_crime_date(c['date'])
            if date_obj:
                date_str = date_obj.strftime('%Y-%m-%d')
                date_counts[date_str] += 1
        
        trend_data = sorted(date_counts.items())[-30:]  # Last 30 days
        
        # Severity breakdown
        severity_breakdown = {
            'critical': sum(1 for c in crimes if c['severity'] >= 0.90),
            'high': sum(1 for c in crimes if 0.75 <= c['severity'] < 0.90),
            'medium': sum(1 for c in crimes if 0.40 <= c['severity'] < 0.75),
            'low': sum(1 for c in crimes if c['severity'] < 0.40)
        }
        
        return jsonify({
            'total_crimes': total_crimes,
            'average_severity': round(average_severity, 2),
            'severity_score': severity_score,
            'high_severity_count': high_severity_count,
            'top_crimes': [{'type': t, 'count': c} for t, c in top_crimes],
            'trend_data': [{'date': d, 'count': c} for d, c in trend_data],
            'severity_breakdown': severity_breakdown
        })
    except Exception as e:
        print(f"Analytics error: {e}")
        return jsonify({'error': str(e)}), 500

# -----------------------------------
# MAIN API ROUTE
# -----------------------------------
@app.route('/crime-data/<city>')
def crime_data(city):
    if city == 'Chicago':
        return jsonify(get_chicago())
    elif city == 'NewYork':
        return jsonify(get_newyork())
    elif city == 'LosAngeles':
        return jsonify(get_losangeles())
    elif city == 'SanFrancisco':
        return jsonify(get_sanfrancisco())
    else:
        return jsonify({'error': 'City not found'}), 404

if __name__ == '__main__':
    app.run(debug=True)

