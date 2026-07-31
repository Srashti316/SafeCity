// =====================================
// MAP INITIALIZATION
// =====================================
var map = L.map('map').setView([41.8781, -87.6298], 11);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

// =====================================
// GLOBAL VARIABLES
// =====================================
let markers = [];
let heatLayer;
let currentCity = 'Chicago';
let currentAnalytics = null;

// =====================================
// COLOR CODING FUNCTIONS
// =====================================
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
        // Add marker with color coding
        const markerColor = getSeverityColor(crime.severity);
        const marker = L.circleMarker([crime.lat, crime.lng], {
            radius: 5,
            fillColor: markerColor,
            color: markerColor,
            weight: 1,
            opacity: 0.8,
            fillOpacity: 0.6
        }).addTo(map);
        
        marker.bindPopup(`
            <div style="font-size: 12px;">
                <b>${crime.type}</b><br>
                <small>${crime.date}</small><br>
                <span style="color: ${markerColor}">●</span> Severity: ${(crime.severity * 100).toFixed(0)}/100
            </div>
        `);
        
        marker.on('click', function() {
            document.getElementById('area-name').innerText = crime.type;
            document.getElementById('crime-count').innerText = analytics.total_crimes;
            document.getElementById('danger-time').innerText = crime.date;
            document.getElementById('common-crime').innerText = crime.type;
        });
        
        markers.push(marker);
        heatData.push([crime.lat, crime.lng, crime.severity]);
    });
    
    // Add heatmap layer
    heatLayer = L.heatLayer(heatData, {
        radius: 30,
        blur: 20,
        maxZoom: 17,
        minOpacity: 0.3,
        max: 1.0
    }).addTo(map);
    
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