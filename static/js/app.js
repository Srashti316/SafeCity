// =====================================
// MAP INITIALIZATION
// =====================================
var map = L.map('map').setView([41.8781, -87.6298], 11);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

// ===== CRIME TYPE ICONS =====
const CRIME_ICONS = {
    'HOMICIDE': '🔴',
    'MURDER': '🔴',
    'ROBBERY': '🟠',
    'ARMED ROBBERY': '🟠',
    'ASSAULT': '🟡',
    'AGGRAVATED ASSAULT': '🟡',
    'RAPE': '🔴',
    'SEXUAL ASSAULT': '🔴',
    'CRIMINAL SEXUAL ASSAULT': '🔴',
    'BURGLARY': '🟡',
    'THEFT': '🟢',
    'LARCENY': '🟢',
    'VEHICLE THEFT': '🟡',
    'AUTO THEFT': '🟡',
    'NARCOTICS': '🟡',
    'DRUG': '🟡',
    'DRUG/NARCOTIC': '🟡',
    'CRIMINAL DAMAGE': '🟢',
    'ARSON': '🔴',
    'DEFAULT': '🔵'
};

function getCrimeIcon(crimeType) {
    if (!crimeType) return CRIME_ICONS['DEFAULT'];
    
    const upper = crimeType.toUpperCase();
    for (const [key, icon] of Object.entries(CRIME_ICONS)) {
        if (upper.includes(key) || key.includes(upper)) {
            return icon;
        }
    }
    return CRIME_ICONS['DEFAULT'];
}

// =====================================
// GLOBAL VARIABLES
// =====================================
let markers = [];
let heatLayer;
let currentCity = 'Chicago';
let currentAnalytics = null;
let showHeatmap = true;
let showMarkers = true;
let markerClusterGroup;

// =====================================
// CREATE CUSTOM MARKER WITH ICON
// =====================================
function createCrimeMarker(lat, lng, crime, markerColor) {
    const icon = getCrimeIcon(crime.type);
    const severity = crime.severity;
    
    // Create custom HTML element for marker
    const markerSize = 28 + (severity * 12); // 28-40px based on severity
    const markerHTML = `
        <div style="
            display: flex;
            align-items: center;
            justify-content: center;
            width: ${markerSize}px;
            height: ${markerSize}px;
            background: ${markerColor};
            border: 2px solid rgba(255, 255, 255, 0.8);
            border-radius: 50%;
            font-size: ${markerSize * 0.6}px;
            box-shadow: 0 0 ${8 + severity * 8}px rgba(0, 0, 0, 0.4), 0 0 ${4 + severity * 4}px ${markerColor};
            cursor: pointer;
            transition: all 0.2s ease;
        " class="crime-marker">
            ${icon}
        </div>
    `;
    
    const customIcon = L.divIcon({
        html: markerHTML,
        iconSize: [markerSize, markerSize],
        iconAnchor: [markerSize / 2, markerSize / 2],
        popupAnchor: [0, -markerSize / 2]
    });
    
    const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
    
    // Enhanced popup
    marker.bindPopup(`
        <div style="font-size: 12px; min-width: 200px; color: #333; font-family: 'Segoe UI', sans-serif;">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 10px;">
                <span style="font-size: 20px;">${icon}</span>
                <b style="color: #222;">${crime.type}</b>
            </div>
            <div style="border-top: 1px solid #ddd; padding-top: 8px; margin-top: 8px;">
                <div style="margin-bottom: 6px;">
                    <small style="color: #666;">📅 Date:</small> <strong>${crime.date}</strong>
                </div>
                <div style="margin-bottom: 6px;">
                    <small style="color: #666;">📍 Location:</small> <strong>${crime.lat.toFixed(3)}, ${crime.lng.toFixed(3)}</strong>
                </div>
                <div style="margin-bottom: 6px;">
                    <small style="color: #666;">⚠️ Severity:</small> <span style="color: ${markerColor}; font-weight: bold;">● ${(crime.severity * 100).toFixed(0)}/100</span>
                </div>
                <small style="color: #777; display: block; margin-top: 8px; font-style: italic;">${crime.description}</small>
            </div>
        </div>
    `);
    
    // Hover effect
    marker.on('mouseover', function() {
        const elem = document.querySelector('.leaflet-marker-icon');
        if (elem) elem.style.transform = 'scale(1.2)';
    });
    
    marker.on('mouseout', function() {
        const elem = document.querySelector('.leaflet-marker-icon');
        if (elem) elem.style.transform = 'scale(1)';
    });
    
    marker.on('click', function() {
        document.getElementById('area-name').innerText = `${icon} ${crime.type}`;
        document.getElementById('crime-count').innerText = '1 incident';
        document.getElementById('danger-time').innerText = crime.date;
        document.getElementById('common-crime').innerText = crime.type;
    });
    
    return marker;
}
function getSeverityColor(severity) {
    if (severity >= 0.90) return '#dc2626'; // Critical - Red
    if (severity >= 0.75) return '#ea580c'; // High - Orange
    if (severity >= 0.40) return '#f59e0b'; // Medium - Yellow
    return '#10b981'; // Low - Green
}

function getRiskLevelText(severityScore) {
    if (severityScore >= 80) return 'CRITICAL';
    if (severityScore >= 60) return 'HIGH';
    if (severityScore >= 40) return 'MEDIUM';
    return 'LOW';
}

function getRiskLevelColor(severityScore) {
    if (severityScore >= 80) return '#dc2626';
    if (severityScore >= 60) return '#ea580c';
    if (severityScore >= 40) return '#f59e0b';
    return '#10b981';
}

// =====================================
// LOAD CITY DATA
// =====================================
function loadCityData(city) {
    currentCity = city;
    
    // Clear old data
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    
    if (heatLayer) map.removeLayer(heatLayer);
    
    // Update UI
    document.getElementById('total-crimes').innerText = 'Loading...';
    document.getElementById('crime-severity').innerText = 'Loading...';
    document.getElementById('unsafe-areas').innerText = 'Loading...';
    document.getElementById('common-crime-card').innerText = 'Loading...';
    
    // City centers
    const cityCenters = {
        Chicago: [41.8781, -87.6298],
        NewYork: [40.7128, -74.0060],
        LosAngeles: [34.0522, -118.2437],
        SanFrancisco: [37.7749, -122.4194]
    };
    
    map.setView(cityCenters[city], 11);
    
    // Fetch analytics and crime data in parallel
    Promise.all([
        fetch(`/analytics/${city}`).then(r => r.json()),
        fetch(`/crime-data/${city}`).then(r => r.json())
    ])
    .then(([analytics, crimeData]) => {
        currentAnalytics = analytics;
        processAndDisplayData(crimeData, analytics);
    })
    .catch(error => {
        console.error('Error loading data:', error);
        document.getElementById('total-crimes').innerText = 'Error loading data';
    });
}

// =====================================
// CREATE MAP LEGEND
// =====================================
function createMapLegend() {
    const legendDiv = document.createElement('div');
    legendDiv.className = 'map-legend';
    legendDiv.innerHTML = `
        <h4>🔥 Severity Heatmap</h4>
        <div class="legend-item">
            <div class="legend-color" style="background: #10b981;"></div>
            <span class="legend-text"><strong>Low</strong><br><small>0-39%</small></span>
        </div>
        <div class="legend-item">
            <div class="legend-color" style="background: #f59e0b;"></div>
            <span class="legend-text"><strong>Medium</strong><br><small>40-74%</small></span>
        </div>
        <div class="legend-item">
            <div class="legend-color" style="background: #ea580c;"></div>
            <span class="legend-text"><strong>High</strong><br><small>75-89%</small></span>
        </div>
        <div class="legend-item">
            <div class="legend-color" style="background: #dc2626;"></div>
            <span class="legend-text"><strong>Critical</strong><br><small>90-100%</small></span>
        </div>
    `;
    
    // Remove old legend if exists
    const oldLegend = document.querySelector('.map-legend');
    if (oldLegend) oldLegend.remove();
    
    // Append to map container
    const mapContainer = document.getElementById('map');
    mapContainer.style.position = 'relative';
    mapContainer.appendChild(legendDiv);
}

// =====================================
// PROCESS AND DISPLAY DATA
// =====================================
function processAndDisplayData(crimeData, analytics) {
    if (!crimeData || crimeData.length === 0) {
        document.getElementById('total-crimes').innerText = '0';
        document.getElementById('crime-severity').innerText = 'N/A';
        return;
    }
    
    // ===== UPDATE CARDS =====
    document.getElementById('total-crimes').innerText = analytics.total_crimes;
    
    const riskLevel = getRiskLevelText(analytics.severity_score);
    const riskColor = getRiskLevelColor(analytics.severity_score);
    const severityElement = document.getElementById('crime-severity');
    severityElement.innerText = riskLevel;
    severityElement.style.color = riskColor;
    
    document.getElementById('unsafe-areas').innerText = analytics.severity_breakdown.critical + analytics.severity_breakdown.high;
    
    if (analytics.top_crimes.length > 0) {
        document.getElementById('common-crime-card').innerText = analytics.top_crimes[0].type;
    }
    
    // ===== UPDATE AREA PANEL =====
    const riskLevelEl = document.getElementById('risk-level');
    riskLevelEl.innerText = riskLevel;
    riskLevelEl.style.color = riskColor;
    
    // ===== ADD MARKERS AND HEATMAP =====
    let heatData = [];
    
    crimeData.forEach(crime => {
        // Get marker color based on severity
        const markerColor = getSeverityColor(crime.severity);
        
        // Create custom marker with icon
        const marker = createCrimeMarker(crime.lat, crime.lng, crime, markerColor);
        markers.push(marker);
        
        // Add to heatmap with severity as weight
        // Use severity value directly for intensity (0.0-1.0)
        heatData.push([crime.lat, crime.lng, crime.severity]);
    });
    
    // Add heatmap layer with vibrant gradient
    heatLayer = L.heatLayer(heatData, {
        radius: 40,           // Larger radius for smooth coverage
        blur: 30,             // More blur for seamless gradient
        maxZoom: 18,
        minOpacity: 0.15,     // Very subtle at edges
        max: 1.0,             // Severity is already 0-1 scale
        gradient: {
            0.0: '#0c1d5c',   // Deep blue (outer edges)
            0.15: '#1248a8',  // Blue
            0.3: '#0891b2',   // Cyan
            0.45: '#06b6d4',  // Light cyan
            0.6: '#a3e635',   // Yellow-green (warm up)
            0.75: '#fbbf24',  // Yellow
            0.85: '#f97316',  // Orange
            1.0: '#dc2626'    // Red (critical hotspots)
        }
    }).addTo(map);
    
    // ===== CREATE LEGEND =====
    createMapLegend();
    
    // ===== CREATE CHARTS =====
    updateCharts(analytics);
}

// =====================================
// UPDATE CHARTS
// =====================================
function updateCharts(analytics) {
    // Destroy old charts
    if (window.categoryChartInstance) window.categoryChartInstance.destroy();
    if (window.trendChartInstance) window.trendChartInstance.destroy();
    if (window.severityChartInstance) window.severityChartInstance.destroy();
    
    // ===== CRIME CATEGORIES CHART =====
    if (analytics.top_crimes && analytics.top_crimes.length > 0) {
        const topCrimes = analytics.top_crimes.slice(0, 8);
        const labels = topCrimes.map(c => c.type.substring(0, 20));
        const values = topCrimes.map(c => c.count);
        
        window.categoryChartInstance = new Chart(
            document.getElementById('categoryChart'),
            {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Crime Count',
                        data: values,
                        backgroundColor: [
                            '#38bdf8', '#06b6d4', '#0891b2', '#0e7490',
                            '#164e63', '#1e3a8a', '#1e40af', '#1e3a8a'
                        ],
                        borderRadius: 5,
                        borderSkipped: false
                    }]
                },
                options: {
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        x: { ticks: { color: '#cbd5e1' }, grid: { color: '#334155' } },
                        y: { ticks: { color: '#cbd5e1' }, grid: { display: false } }
                    }
                }
            }
        );
    }
    
    // ===== CRIME TREND CHART =====
    if (analytics.trend_data && analytics.trend_data.length > 0) {
        const trendDates = analytics.trend_data.map(t => t.date.substring(5));
        const trendCounts = analytics.trend_data.map(t => t.count);
        
        window.trendChartInstance = new Chart(
            document.getElementById('trendChart'),
            {
                type: 'line',
                data: {
                    labels: trendDates,
                    datasets: [{
                        label: 'Daily Crimes',
                        data: trendCounts,
                        borderColor: '#38bdf8',
                        backgroundColor: 'rgba(56, 189, 248, 0.1)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: true,
                        pointRadius: 3,
                        pointBackgroundColor: '#38bdf8'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        legend: { labels: { color: '#cbd5e1' } }
                    },
                    scales: {
                        y: { 
                            ticks: { color: '#cbd5e1' },
                            grid: { color: '#334155' },
                            beginAtZero: true
                        },
                        x: { 
                            ticks: { color: '#cbd5e1' },
                            grid: { color: '#334155' }
                        }
                    }
                }
            }
        );
    }
}

// =====================================
// TOGGLE HEATMAP
// =====================================
function toggleHeatmap() {
    const btn = document.getElementById('toggleHeatmap');
    if (heatLayer) {
        if (showHeatmap) {
            map.removeLayer(heatLayer);
            btn.style.opacity = '0.5';
        } else {
            map.addLayer(heatLayer);
            btn.style.opacity = '1';
        }
        showHeatmap = !showHeatmap;
    }
}

// =====================================
// TOGGLE MARKERS
// =====================================
function toggleMarkers() {
    const btn = document.getElementById('toggleMarkers');
    if (markerClusterGroup) {
        if (showMarkers) {
            map.removeLayer(markerClusterGroup);
            btn.style.opacity = '0.5';
        } else {
            map.addLayer(markerClusterGroup);
            btn.style.opacity = '1';
        }
        showMarkers = !showMarkers;
    }
}

// =====================================
// INITIAL LOAD
// =====================================
loadCityData('Chicago');

// =====================================
// CITY DROPDOWN EVENT LISTENER
// =====================================
document.getElementById('citySelect').addEventListener('change', function() {
    loadCityData(this.value);
});

// =====================================
// MAP BUTTON EVENT LISTENER
// =====================================
document.getElementById('openMapBtn').addEventListener('click', function() {
    document.querySelector('.map-section').scrollIntoView({ behavior: 'smooth' });
});

// =====================================
// TOGGLE BUTTONS EVENT LISTENERS
// =====================================
document.getElementById('toggleHeatmap').addEventListener('click', toggleHeatmap);
document.getElementById('toggleMarkers').addEventListener('click', toggleMarkers);
