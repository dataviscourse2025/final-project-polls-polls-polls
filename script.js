// python -m http.server 8080

// Main JavaScript file for Polls Polls Polls

// Global variables
let allElectionData = {}; // Store data for all years
let electionData = {}; // Current year's county data
let stateData = {}; // Current year's state data
let previousElectionData = {}; // Previous year's county data
let previousStateData = {}; // Previous year's state data
let currentView = 'county';
let currentYear = 2024;
let currentVizType = 'choropleth'; // 'choropleth', 'circles', 'shift', or 'electoral'
let usTopoJSON = null;
let nationalData = {}; // Store national vote totals by year
let demographicData = {}; // Store county demographic data
let currentDemographicFilter = 'none'; // Current demographic filter type
let currentDemographicThreshold = 0; // Minimum percentage threshold
let currentZoomedState = null; // Track which state is zoomed in (null = full US view)
let zoom = null; // D3 zoom behavior

// Electoral votes by state (as of 2020-2030 based on 2020 census)
const electoralVotes = {
    'CA': 54, 'TX': 40, 'FL': 30, 'NY': 28, 'PA': 19, 'IL': 19, 'OH': 17, 'GA': 16,
    'NC': 16, 'MI': 15, 'NJ': 14, 'VA': 13, 'WA': 12, 'AZ': 11, 'TN': 11, 'MA': 11,
    'IN': 11, 'MD': 10, 'MO': 10, 'WI': 10, 'CO': 10, 'MN': 10, 'SC': 9, 'AL': 9,
    'LA': 8, 'KY': 8, 'OR': 8, 'OK': 7, 'CT': 7, 'UT': 6, 'IA': 6, 'NV': 6, 'AR': 6,
    'MS': 6, 'KS': 6, 'NM': 5, 'NE': 5, 'ID': 4, 'WV': 4, 'HI': 4, 'NH': 4, 'ME': 4,
    'RI': 4, 'MT': 4, 'DE': 3, 'SD': 3, 'ND': 3, 'AK': 3, 'DC': 3, 'VT': 3, 'WY': 3
};

// Helper function to get CSS variable color for dark mode compatibility
function getCSSColor(variableName) {
    return getComputedStyle(document.documentElement).getPropertyValue(variableName).trim();
}

// Approximate grid positions for electoral vote circles (x, y grid coordinates)
const stateGridPositions = {
    'WA': {x: 1, y: 1}, 'OR': {x: 1, y: 2}, 'CA': {x: 1, y: 3}, 
    'MT': {x: 2, y: 1}, 'ID': {x: 2, y: 2}, 'NV': {x: 2, y: 3}, 'AZ': {x: 2, y: 4},
    'WY': {x: 3, y: 1}, 'UT': {x: 3, y: 2}, 'CO': {x: 3, y: 3}, 'NM': {x: 3, y: 4},
    'ND': {x: 4, y: 1}, 'SD': {x: 4, y: 2}, 'NE': {x: 4, y: 3}, 'KS': {x: 4, y: 4}, 'OK': {x: 4, y: 5}, 'TX': {x: 4, y: 6},
    'MN': {x: 5, y: 2}, 'IA': {x: 5, y: 3}, 'MO': {x: 5, y: 4}, 'AR': {x: 5, y: 5}, 'LA': {x: 5, y: 6},
    'WI': {x: 6, y: 2}, 'IL': {x: 6, y: 3}, 'TN': {x: 6, y: 4}, 'MS': {x: 6, y: 5}, 
    'MI': {x: 7, y: 1}, 'IN': {x: 7, y: 3}, 'KY': {x: 7, y: 4}, 'AL': {x: 7, y: 5},
    'OH': {x: 8, y: 2}, 'WV': {x: 8, y: 3}, 'GA': {x: 8, y: 5},
    'PA': {x: 9, y: 2}, 'VA': {x: 9, y: 4}, 'SC': {x: 9, y: 5},
    'NY': {x: 10, y: 1}, 'NJ': {x: 10, y: 3}, 'NC': {x: 10, y: 5},
    'VT': {x: 11, y: 0}, 'MA': {x: 11, y: 1}, 'MD': {x: 10, y: 4}, 'DC': {x: 10, y: 4},
    'CT': {x: 11, y: 2}, 'RI': {x: 11.5, y: 1.5}, 'DE': {x: 10.5, y: 3.5}, 
    'FL': {x: 10, y: 6},
    'ME': {x: 12, y: 0}, 'NH': {x: 11.5, y: 0.5},
    'AK': {x: 0, y: 6}, 'HI': {x: 0, y: 5}
};

document.addEventListener('DOMContentLoaded', function() {
    console.log('Page loaded successfully!');
    
    // Initialize your application here
    init();
});

async function init() {
    console.log('Application initialized');
    
    // Load election data first, then create the map
    await loadElectionData();
    await loadDemographicData();
    await createUSMap();
    createTimeSeriesChart();
    createScatterplot();
    createVolatilityChart();
    createSwingStatesChart();
    createRegressionChart();
    
    // Set up dropdown listener
    document.getElementById('view-select').addEventListener('change', (e) => {
        currentView = e.target.value;
        updateMapView();
    });
    
    // Set up visualization type dropdown listener
    document.getElementById('viz-type-select').addEventListener('change', (e) => {
        currentVizType = e.target.value;
        updateMapView();
    });
    
    // Set up year slider listener
    const yearSlider = document.getElementById('year-slider');
    const yearDisplay = document.getElementById('year-display');
    const yearSlider2 = document.getElementById('year-slider-2');
    const yearDisplay2 = document.getElementById('year-display-2');
    
    // Function to update year across all controls
    function updateYear(year) {
        currentYear = year;
        yearDisplay.textContent = currentYear;
        yearDisplay2.textContent = currentYear;
        yearSlider.value = year;
        yearSlider2.value = year;
        processYearData(currentYear);
        updateMapView();
        updateYearMarker();
        updateScatterplot();
        createRegressionChart();
    }
    
    yearSlider.addEventListener('input', (e) => {
        updateYear(parseInt(e.target.value));
    });
    
    yearSlider2.addEventListener('input', (e) => {
        updateYear(parseInt(e.target.value));
    });
    
    // Make tick marks clickable for first slider
    document.querySelectorAll('.tick').forEach(tick => {
        tick.addEventListener('click', (e) => {
            const year = parseInt(e.target.dataset.year);
            updateYear(year);
        });
    });
    
    // Make tick marks clickable for second slider
    document.querySelectorAll('.tick-2').forEach(tick => {
        tick.addEventListener('click', (e) => {
            const year = parseInt(e.target.dataset.year);
            updateYear(year);
        });
    });
    
    // Set up demographic filter listeners
    const demographicSelect = document.getElementById('demographic-select');
    const demographicSlider = document.getElementById('demographic-slider');
    const demographicSliderContainer = document.getElementById('demographic-slider-container');
    
    // Set up tab navigation
    setupTabNavigation();
    
    // Set up view toggle (tab vs grid)
    setupViewToggle();
    
    // Dark mode is handled by dark-mode.js
    const demographicValue = document.getElementById('demographic-value');
    const filterUnit = document.getElementById('filter-unit');
    
    demographicSelect.addEventListener('change', (e) => {
        currentDemographicFilter = e.target.value;
        if (currentDemographicFilter === 'none') {
            demographicSliderContainer.style.display = 'none';
        } else {
            demographicSliderContainer.style.display = 'block';
            
            // Adjust slider range and display based on filter type
            if (currentDemographicFilter === 'income') {
                demographicSlider.min = 0;
                demographicSlider.max = 150000;
                demographicSlider.step = 5000;
                demographicSlider.value = 0;
                filterUnit.textContent = '';
                demographicValue.textContent = '$0';
            } else {
                demographicSlider.min = 0;
                demographicSlider.max = 100;
                demographicSlider.step = 5;
                demographicSlider.value = 0;
                filterUnit.textContent = '%';
                demographicValue.textContent = '0';
            }
            currentDemographicThreshold = 0;
        }
        updateMapView();
    });
    
    demographicSlider.addEventListener('input', (e) => {
        currentDemographicThreshold = parseInt(e.target.value);
        if (currentDemographicFilter === 'income') {
            demographicValue.textContent = '$' + currentDemographicThreshold.toLocaleString();
        } else {
            demographicValue.textContent = currentDemographicThreshold;
        }
        updateMapView();
    });
    
    // Set up reset zoom button listener
    document.getElementById('reset-zoom-btn').addEventListener('click', resetZoom);
}

async function loadElectionData() {
    try {
        // Load the CSV file
        const data = await d3.csv('data/countypres_2000-2024.csv');
        console.log('Election data loaded:', data.length, 'rows');
        
        // Store all data organized by year
        data.forEach(row => {
            const year = row.year;
            if (!allElectionData[year]) {
                allElectionData[year] = [];
            }
            allElectionData[year].push(row);
        });
        
        console.log('Data loaded for years:', Object.keys(allElectionData).sort());
        
        // Calculate national totals for time series
        calculateNationalTotals();
        
        // Process initial year (2024)
        processYearData(currentYear);
        
    } catch (error) {
        console.error('Error loading election data:', error);
    }
}

async function loadDemographicData() {
    try {
        // Load the demographic CSV file
        const data = await d3.csv('data/county_complete.csv');
        console.log('Demographic data loaded:', data.length, 'rows');
        
        // Store demographic data by FIPS code
        data.forEach(row => {
            // Pad FIPS code to 5 digits with leading zeros to match election data format
            const fips = row.fips.padStart(5, '0');
            
            // Parse demographic percentages (using 2010 data as it's most complete)
            demographicData[fips] = {
                white: parseFloat(row.white_2010) || 0,
                black: parseFloat(row.black_2010) || 0,
                hispanic: parseFloat(row.hispanic_2010) || 0,
                asian: parseFloat(row.asian_2010) || 0,
                native: parseFloat(row.native_2010) || 0,
                bachelors: parseFloat(row.bachelors_2010) || 0,
                median_household_income: parseFloat(row.median_household_income_2010) || 0,
                county_name: row.name,
                state: row.state
            };
        });
        
        console.log('Demographic data loaded for', Object.keys(demographicData).length, 'counties');
        
    } catch (error) {
        console.error('Error loading demographic data:', error);
    }
}

function processYearData(year) {
    const yearString = year.toString();
    const yearData = allElectionData[yearString];
    
    if (!yearData) {
        console.warn(`No data available for year ${year}`);
        return;
    }
    
    console.log(`Processing data for year ${year}:`, yearData.length, 'rows');
    
    // Reset current data
    electionData = {};
    stateData = {};
    previousElectionData = {};
    previousStateData = {};
    
    // Also process previous election year for shift calculations
    const previousYear = year - 4;
    const previousYearString = previousYear.toString();
    const previousYearData = allElectionData[previousYearString];
    
    if (previousYearData) {
        console.log(`Processing previous year ${previousYear} for comparison`);
    }
    
    // Process data by county FIPS code
    yearData.forEach(row => {
        const fips = row.county_fips;
        const party = row.party;
        const votes = +row.candidatevotes;
        
        // Convert FIPS to 5-digit string with leading zeros
        const fipsInt = Math.floor(parseFloat(fips));
        const fipsFormatted = fipsInt.toString().padStart(5, '0');
        
        if (!electionData[fipsFormatted]) {
            electionData[fipsFormatted] = {
                county_name: row.county_name,
                state: row.state,
                republican: 0,
                democrat: 0,
                other: 0,
                total: +row.totalvotes
            };
        }
        
        // Accumulate votes by party
        if (party === 'REPUBLICAN') {
            electionData[fipsFormatted].republican += votes;
        } else if (party === 'DEMOCRAT') {
            electionData[fipsFormatted].democrat += votes;
        } else {
            electionData[fipsFormatted].other += votes;
        }
    });
    
    console.log('Processed election data for', Object.keys(electionData).length, 'counties');
    
    // Also aggregate data by state
    yearData.forEach(row => {
        const state = row.state_po;
        const party = row.party;
        const votes = +row.candidatevotes;
        
        if (!stateData[state]) {
            stateData[state] = {
                state_name: row.state,
                republican: 0,
                democrat: 0,
                other: 0,
                total: 0
            };
        }
        
        stateData[state].total += votes;
        
        if (party === 'REPUBLICAN') {
            stateData[state].republican += votes;
        } else if (party === 'DEMOCRAT') {
            stateData[state].democrat += votes;
        } else {
            stateData[state].other += votes;
        }
    });
    
    console.log('Processed state data for', Object.keys(stateData).length, 'states');
    
    // Process previous year data if it exists
    if (previousYearData) {
        previousYearData.forEach(row => {
            const fips = row.county_fips;
            const party = row.party;
            const votes = +row.candidatevotes;
            
            const fipsInt = Math.floor(parseFloat(fips));
            const fipsFormatted = fipsInt.toString().padStart(5, '0');
            
            if (!previousElectionData[fipsFormatted]) {
                previousElectionData[fipsFormatted] = {
                    county_name: row.county_name,
                    state: row.state,
                    republican: 0,
                    democrat: 0,
                    other: 0,
                    total: +row.totalvotes
                };
            }
            
            if (party === 'REPUBLICAN') {
                previousElectionData[fipsFormatted].republican += votes;
            } else if (party === 'DEMOCRAT') {
                previousElectionData[fipsFormatted].democrat += votes;
            } else {
                previousElectionData[fipsFormatted].other += votes;
            }
        });
        
        previousYearData.forEach(row => {
            const state = row.state_po;
            const party = row.party;
            const votes = +row.candidatevotes;
            
            if (!previousStateData[state]) {
                previousStateData[state] = {
                    state_name: row.state,
                    republican: 0,
                    democrat: 0,
                    other: 0,
                    total: 0
                };
            }
            
            previousStateData[state].total += votes;
            
            if (party === 'REPUBLICAN') {
                previousStateData[state].republican += votes;
            } else if (party === 'DEMOCRAT') {
                previousStateData[state].democrat += votes;
            } else {
                previousStateData[state].other += votes;
            }
        });
        
        console.log('Processed previous year data for comparison');
    }
}

function getCountyColor(fips) {
    const data = electionData[fips];
    
    // Special handling for Alaska - use state-level data since Alaska reports by district, not census area
    if (fips.startsWith('02')) {
        const alaskaStateData = stateData['AK'];
        if (!alaskaStateData) {
            return '#ccc';
        }
        
        const repVotes = alaskaStateData.republican;
        const demVotes = alaskaStateData.democrat;
        
        if (repVotes > demVotes) {
            const margin = (repVotes - demVotes) / alaskaStateData.total;
            const intensity = Math.min(margin * 2, 1);
            return d3.interpolateReds(0.3 + intensity * 0.6);
        } else if (demVotes > repVotes) {
            const margin = (demVotes - repVotes) / alaskaStateData.total;
            const intensity = Math.min(margin * 2, 1);
            return d3.interpolateBlues(0.3 + intensity * 0.6);
        } else {
            return '#9370DB';
        }
    }
    
    if (!data) {
        return '#ccc'; // Gray for missing data
    }
    
    const repVotes = data.republican;
    const demVotes = data.democrat;
    
    // Determine winner
    if (repVotes > demVotes) {
        // Calculate intensity based on margin
        const margin = (repVotes - demVotes) / data.total;
        const intensity = Math.min(margin * 2, 1); // Scale margin to intensity
        return d3.interpolateReds(0.3 + intensity * 0.6); // Red for Republican
    } else if (demVotes > repVotes) {
        const margin = (demVotes - repVotes) / data.total;
        const intensity = Math.min(margin * 2, 1);
        return d3.interpolateBlues(0.3 + intensity * 0.6); // Blue for Democrat
    } else {
        return '#9370DB'; // Purple for ties (rare)
    }
}

function getStateColor(stateName) {
    const data = stateData[stateName];
    
    if (!data) {
        return '#ccc'; // Gray for missing data
    }
    
    const repVotes = data.republican;
    const demVotes = data.democrat;
    
    // Determine winner with margin-based intensity
    if (repVotes > demVotes) {
        // Calculate intensity based on margin
        const margin = (repVotes - demVotes) / data.total;
        const intensity = Math.min(margin * 2, 1); // Scale margin to intensity
        return d3.interpolateReds(0.3 + intensity * 0.6); // Red for Republican
    } else if (demVotes > repVotes) {
        const margin = (demVotes - repVotes) / data.total;
        const intensity = Math.min(margin * 2, 1);
        return d3.interpolateBlues(0.3 + intensity * 0.6); // Blue for Democrat
    } else {
        return '#9370DB'; // Purple for ties
    }
}

async function createUSMap() {
    // Set up SVG dimensions with extra vertical space for Alaska and Florida
    const width = 960;
    const height = 650;
    
    const svg = d3.select("#us-map")
        .attr("viewBox", [0, -25, width, height])
        .attr("width", "100%")
        .attr("height", "100%");
    
    // Remove any old click handlers
    svg.on("click", null);
    
    // Clear any existing content
    svg.selectAll("*").remove();
    
    try {
        // Load US county data from public source
        // This uses the US Atlas TopoJSON file which includes counties with FIPS codes
        usTopoJSON = await d3.json('https://cdn.jsdelivr.net/npm/us-atlas@3/counties-albers-10m.json');
        
        console.log('US data loaded successfully');
        console.log('Data structure:', usTopoJSON);
        
        // Convert TopoJSON to GeoJSON features for verification
        const counties = topojson.feature(usTopoJSON, usTopoJSON.objects.counties);
        console.log('Counties features:', counties.features.length);
        
        // Now call updateMapView to draw the initial map with proper event handlers
        updateMapView();
        
        console.log('Map rendered successfully');
        
    } catch (error) {
        console.error('Error loading or rendering map:', error);
        d3.select("#county-info")
            .html(`<span style="color: red;">Error loading map data: ${error.message}</span>`);
    }
}

function updateMapView() {
    if (!usTopoJSON) return;
    
    const svg = d3.select("#us-map");
    
    // Always use standard path - no custom projection scaling
    const path = d3.geoPath();
    
    // Clear existing map
    svg.selectAll("*").remove();
    
    // If zoomed, we'll handle it with viewBox transformation after rendering
    if (currentVizType === 'choropleth') {
        // Draw choropleth (color) map
        drawChoroplethMap(svg, path);
    } else if (currentVizType === 'circles') {
        // Draw circle (proportional symbol) map
        drawCircleMap(svg, path);
    } else if (currentVizType === 'shift') {
        // Draw shift arrows map
        drawShiftMap(svg, path);
    } else if (currentVizType === 'electoral') {
        // Draw electoral vote cartogram
        drawElectoralCartogram(svg);
    }
    
    // Apply zoom transformation if needed
    if (currentZoomedState && currentVizType !== 'electoral') {
        applyZoomTransform(svg, path);
    }
    
    // Update the legend
    updateLegend();
    
    console.log(`Map view updated to: ${currentView}, viz type: ${currentVizType}, zoomed: ${currentZoomedState || 'none'}`);
}

// Update the map legend based on current visualization type
function updateLegend() {
    const legend = d3.select("#map-legend");
    legend.html(""); // Clear existing content
    
    if (currentVizType === 'choropleth') {
        // Color map legend
        legend.append("h4").text("Color Map");
        
        // Republican gradient
        const repItem = legend.append("div").attr("class", "legend-gradient");
        repItem.append("div")
            .attr("class", "gradient-bar")
            .style("background", "linear-gradient(to right, rgb(254, 224, 210), rgb(222, 45, 38))");
        repItem.append("span").attr("class", "legend-text").text("Republican");
        
        // Democrat gradient
        const demItem = legend.append("div").attr("class", "legend-gradient");
        demItem.append("div")
            .attr("class", "gradient-bar")
            .style("background", "linear-gradient(to right, rgb(222, 235, 247), rgb(49, 130, 189))");
        demItem.append("span").attr("class", "legend-text").text("Democrat");
        
        // Intensity note
        legend.append("div")
            .attr("class", "legend-text")
            .style("margin-top", "8px")
            .style("font-size", "11px")
            .style("font-style", "italic")
            .text("Darker = Larger margin");
            
    } else if (currentVizType === 'circles') {
        // Circle map legend
        legend.append("h4").text("Circle Map");
        
        legend.append("div")
            .attr("class", "legend-text")
            .style("margin-bottom", "10px")
            .text("Circle size = Total votes");
        
        // Red circle for Republican
        const repItem = legend.append("div").attr("class", "legend-item");
        repItem.append("div")
            .attr("class", "legend-circle")
            .style("width", "16px")
            .style("height", "16px")
            .style("background-color", "#d62728");
        repItem.append("span").attr("class", "legend-text").text("Republican winner");
        
        // Blue circle for Democrat
        const demItem = legend.append("div").attr("class", "legend-item");
        demItem.append("div")
            .attr("class", "legend-circle")
            .style("width", "16px")
            .style("height", "16px")
            .style("background-color", "#1f77b4");
        demItem.append("span").attr("class", "legend-text").text("Democrat winner");
        
    } else if (currentVizType === 'shift') {
        // Shift arrows legend
        legend.append("h4").text("Shift Arrows");
        
        legend.append("div")
            .attr("class", "legend-text")
            .style("margin-bottom", "10px")
            .text("Shows change from previous election");
        
        // Blue arrow for Democrat shift (pointing left)
        const demItem = legend.append("div").attr("class", "legend-item");
        const demSvg = demItem.append("svg")
            .attr("width", "30")
            .attr("height", "10")
            .style("flex-shrink", "0");
        // Add marker definition first
        const demDefs = demSvg.append("defs");
        demDefs.append("marker")
            .attr("id", "legend-arrow-blue")
            .attr("viewBox", "0 0 10 10")
            .attr("refX", 5)
            .attr("refY", 5)
            .attr("markerWidth", 6)
            .attr("markerHeight", 6)
            .attr("orient", "auto")
            .append("path")
            .attr("d", "M 10 0 L 0 5 L 10 10 z")
            .attr("fill", "#1f77b4");
        // Then add line
        demSvg.append("line")
            .attr("x1", 25)
            .attr("y1", 5)
            .attr("x2", 5)
            .attr("y2", 5)
            .attr("stroke", "#1f77b4")
            .attr("stroke-width", 2)
            .attr("marker-start", "url(#legend-arrow-blue)");
        demItem.append("span").attr("class", "legend-text").text("← Shift toward Democrat");
        
        // Red arrow for Republican shift (pointing right)
        const repItem = legend.append("div").attr("class", "legend-item");
        const repSvg = repItem.append("svg")
            .attr("width", "30")
            .attr("height", "10")
            .style("flex-shrink", "0");
        repSvg.append("line")
            .attr("x1", 0)
            .attr("y1", 5)
            .attr("x2", 30)
            .attr("y2", 5)
            .attr("stroke", "#d62728")
            .attr("stroke-width", 2)
            .attr("marker-end", "url(#legend-arrow-red)");
        // Add marker definition
        const repDefs = repSvg.append("defs");
        repDefs.append("marker")
            .attr("id", "legend-arrow-red")
            .attr("viewBox", "0 0 10 10")
            .attr("refX", 10)
            .attr("refY", 5)
            .attr("markerWidth", 6)
            .attr("markerHeight", 6)
            .attr("orient", "auto")
            .append("path")
            .attr("d", "M 0 0 L 10 5 L 0 10 z")
            .attr("fill", "#d62728");
        repItem.append("span").attr("class", "legend-text").text("Shift toward Republican →");
        
        // Length note
        legend.append("div")
            .attr("class", "legend-text")
            .style("margin-top", "8px")
            .style("font-size", "11px")
            .style("font-style", "italic")
            .text("Longer arrow = Larger shift");
            
    } else if (currentVizType === 'electoral') {
        // Electoral votes legend
        legend.append("h4").text("Electoral Votes");
        
        legend.append("div")
            .attr("class", "legend-text")
            .style("margin-bottom", "10px")
            .text("Each circle = 1 electoral vote");
        
        // Red for Republican
        const repItem = legend.append("div").attr("class", "legend-item");
        repItem.append("div")
            .attr("class", "legend-color")
            .style("background-color", "#d62728");
        repItem.append("span").attr("class", "legend-text").text("Republican");
        
        // Blue for Democrat
        const demItem = legend.append("div").attr("class", "legend-item");
        demItem.append("div")
            .attr("class", "legend-color")
            .style("background-color", "#1f77b4");
        demItem.append("span").attr("class", "legend-text").text("Democrat");
        
        // Winner note
        const winnerCount = legend.append("div")
            .attr("class", "legend-text")
            .style("margin-top", "10px")
            .style("font-size", "11px")
            .style("font-weight", "600");
        
        // Calculate electoral vote counts if data is available
        if (Object.keys(stateData).length > 0) {
            let repVotes = 0;
            let demVotes = 0;
            
            for (const [stateAbbr, data] of Object.entries(stateData)) {
                const votes = electoralVotes[stateAbbr] || 0;
                if (data.republican > data.democrat) {
                    repVotes += votes;
                } else {
                    demVotes += votes;
                }
            }
            
            winnerCount.html(`<span style="color: #d62728">${repVotes}</span> vs <span style="color: #1f77b4">${demVotes}</span> (270 to win)`);
        }
    }
}

// Apply viewBox zoom transformation to focus on a state
function applyZoomTransform(svg, path) {
    const counties = topojson.feature(usTopoJSON, usTopoJSON.objects.counties);
    const stateCounties = counties.features.filter(d => d.id.substring(0, 2) === currentZoomedState);
    
    if (stateCounties.length === 0) return;
    
    // Calculate bounding box of the state
    const bounds = path.bounds({type: "FeatureCollection", features: stateCounties});
    const [[x0, y0], [x1, y1]] = bounds;
    
    // Add padding
    const padding = 20;
    const width = x1 - x0;
    const height = y1 - y0;
    
    // Set viewBox to focus on the state
    svg.attr("viewBox", `${x0 - padding} ${y0 - padding} ${width + padding * 2} ${height + padding * 2}`);
}

// Helper function to check if a county passes the demographic filter
function countyPassesDemographicFilter(fips) {
    // If no filter is active, all counties pass
    if (currentDemographicFilter === 'none') {
        return true;
    }
    
    // Get demographic data for this county
    const demo = demographicData[fips];
    if (!demo) {
        return false; // If we don't have demographic data, hide the county
    }
    
    // Check if the selected demographic meets the threshold
    let value = 0;
    switch (currentDemographicFilter) {
        case 'white':
            value = demo.white;
            break;
        case 'black':
            value = demo.black;
            break;
        case 'hispanic':
            value = demo.hispanic;
            break;
        case 'asian':
            value = demo.asian;
            break;
        case 'native':
            value = demo.native;
            break;
        case 'bachelors':
            value = demo.bachelors;
            break;
        case 'income':
            value = demo.median_household_income;
            break;
    }
    
    return value >= currentDemographicThreshold;
}

// Helper function to get state FIPS code from county FIPS code
function getStateFipsFromCounty(countyFips) {
    // Ensure FIPS is padded to 5 digits before extracting state code
    const paddedFips = String(countyFips).padStart(5, '0');
    return paddedFips.substring(0, 2);
}

// Helper function to get state abbreviation from state FIPS code
function getStateAbbrFromFips(stateFips) {
    const stateFipsToAbbr = {
        '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO', '09': 'CT', '10': 'DE',
        '11': 'DC', '12': 'FL', '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN', '19': 'IA',
        '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME', '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN',
        '28': 'MS', '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH', '34': 'NJ', '35': 'NM',
        '36': 'NY', '37': 'NC', '38': 'ND', '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI',
        '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT', '50': 'VT', '51': 'VA', '53': 'WA',
        '54': 'WV', '55': 'WI', '56': 'WY'
    };
    return stateFipsToAbbr[stateFips] || null;
}

// Zoom to a specific state
function zoomToState(stateFips, stateAbbr) {
    currentZoomedState = stateFips;
    
    // Show the reset button
    d3.select("#reset-zoom-btn").style("display", "block");
    
    // Update info display
    d3.select("#county-info").html(`<strong>Viewing:</strong> ${stateAbbr || 'State'}<br><em>Click on a county for details</em>`);
    
    // Re-render the map with the zoom
    updateMapView();
    
    // Update regression chart to show only this state's counties
    createRegressionChart();
    
    console.log(`Zoomed to state: ${stateFips} (${stateAbbr})`);
}

// Reset zoom to show full US map
function resetZoom() {
    currentZoomedState = null;
    
    // Hide the reset button
    d3.select("#reset-zoom-btn").style("display", "none");
    
    // Reset SVG viewBox to default
    d3.select("#us-map").attr("viewBox", "0 -25 960 650");
    
    // Clear info display
    d3.select("#county-info").html("<em>Hover over a county or state to see details</em>");
    
    // Re-render the map
    updateMapView();
    
    // Reset regression chart to show all counties
    createRegressionChart();
    
    console.log("Zoom reset to full US view");
}

function drawChoroplethMap(svg, path) {
    console.log("===== drawChoroplethMap called =====", "currentView:", currentView, "currentZoomedState:", currentZoomedState);
    
    if (currentView === 'county') {
        // Draw county view
        const counties = topojson.feature(usTopoJSON, usTopoJSON.objects.counties);
        
        // Filter counties if zoomed to a specific state
        const countiesToRender = currentZoomedState 
            ? counties.features.filter(d => {
                // Ensure d.id is a string and pad to 5 digits for consistent comparison
                const countyFips = String(d.id).padStart(5, '0');
                return countyFips.substring(0, 2) === currentZoomedState;
            })
            : counties.features;
        
        svg.append("g")
            .attr("class", "counties")
            .selectAll("path")
            .data(countiesToRender)
            .join("path")
            .attr("class", "county")
            .attr("d", path)
            .attr("data-fips", d => String(d.id).padStart(5, '0'))
            .attr("fill", d => {
                // Pad FIPS code to 5 digits for consistent lookup
                const fips = String(d.id).padStart(5, '0');
                // Check if county passes demographic filter
                if (!countyPassesDemographicFilter(fips)) {
                    return "#e0e0e0"; // Gray out filtered counties
                }
                return getCountyColor(fips);
            })
            .attr("opacity", d => {
                const fips = String(d.id).padStart(5, '0');
                return countyPassesDemographicFilter(fips) ? 1 : 0.3;
            })
            .attr("stroke", "#fff")
            .attr("stroke-width", 0.5)
            .style("cursor", "pointer")
            .on("mouseover", function(event, d) {
                const fips = String(d.id).padStart(5, '0');
                const countyName = d.properties.name || "Unknown County";
                const data = electionData[fips];
                const demo = demographicData[fips];
                const isAlaska = fips.startsWith('02');
                
                let infoHTML = `<strong>County:</strong> ${countyName}<br><strong>FIPS Code:</strong> ${fips}`;
                
                if (isAlaska) {
                    infoHTML += `<br><em style="font-size: 0.85em; color: #888;">Note: Alaska displays statewide results (data by legislative district, not census area)</em>`;
                }
                
                if (data) {
                    const winner = data.republican > data.democrat ? 'Republican' : 'Democrat';
                    const repPct = ((data.republican / data.total) * 100).toFixed(1);
                    const demPct = ((data.democrat / data.total) * 100).toFixed(1);
                    
                    infoHTML += `<br><strong>Winner:</strong> ${winner}`;
                    infoHTML += `<br><strong>Republican:</strong> ${data.republican.toLocaleString()} (${repPct}%)`;
                    infoHTML += `<br><strong>Democrat:</strong> ${data.democrat.toLocaleString()} (${demPct}%)`;
                } else {
                    infoHTML += `<br><em>No election data available</em>`;
                }
                
                // Add demographic information
                if (demo) {
                    infoHTML += `<br><br><strong>Demographics (2010):</strong>`;
                    infoHTML += `<br>White: ${demo.white.toFixed(1)}%`;
                    infoHTML += `<br>Black: ${demo.black.toFixed(1)}%`;
                    infoHTML += `<br>Hispanic: ${demo.hispanic.toFixed(1)}%`;
                    infoHTML += `<br>Asian: ${demo.asian.toFixed(1)}%`;
                    infoHTML += `<br>Native American: ${demo.native.toFixed(1)}%`;
                    infoHTML += `<br><br><strong>Education & Income:</strong>`;
                    infoHTML += `<br>Bachelor's+: ${demo.bachelors.toFixed(1)}%`;
                    infoHTML += `<br>Median Income: $${demo.median_household_income.toLocaleString()}`;
                }
                
                d3.select("#county-info").html(infoHTML);
                d3.select(this).attr("stroke", "#000").attr("stroke-width", 2);
            })
            .on("mouseout", function() {
                d3.select(this).attr("stroke", "#fff").attr("stroke-width", 0.5);
            })
            .on("click", function(event, d) {
                event.stopPropagation();
                const fips = String(d.id).padStart(5, '0');
                const stateFips = getStateFipsFromCounty(fips);
                const stateAbbr = getStateAbbrFromFips(stateFips);
                
                console.log(`County clicked in choropleth: ${fips}, State: ${stateFips} (${stateAbbr})`);
                
                // If not zoomed, zoom to the state
                if (!currentZoomedState) {
                    zoomToState(stateFips, stateAbbr);
                } else {
                    console.log("Already zoomed, ignoring click");
                }
            });
        
        // Draw state boundaries
        if (currentZoomedState) {
            // When zoomed, only draw the boundary of the zoomed state
            const states = topojson.feature(usTopoJSON, usTopoJSON.objects.states);
            const zoomedStateFeature = states.features.find(d => d.id === currentZoomedState);
            if (zoomedStateFeature) {
                svg.append("path")
                    .datum(zoomedStateFeature)
                    .attr("class", "state-boundary")
                    .attr("d", path)
                    .attr("fill", "none")
                    .attr("stroke", "#333")
                    .attr("stroke-width", 2)
                    .attr("pointer-events", "none");
            }
        } else {
            // When not zoomed, draw all state boundaries
            svg.append("path")
                .datum(topojson.mesh(usTopoJSON, usTopoJSON.objects.states, (a, b) => a !== b))
                .attr("class", "state-boundary")
                .attr("d", path)
                .attr("pointer-events", "none");
        }
        
        // Draw outer borders (coastlines) - only when not zoomed
        if (!currentZoomedState) {
            svg.append("path")
                .datum(topojson.mesh(usTopoJSON, usTopoJSON.objects.states, (a, b) => a === b))
                .attr("class", "outer-boundary")
                .attr("d", path)
                .attr("fill", "none")
                .attr("stroke", "#333")
                .attr("stroke-width", 2)
                .attr("pointer-events", "none");
        }
            
    } else {
        // Draw state view
        console.log("===== Drawing STATE view in choropleth =====");
        const states = topojson.feature(usTopoJSON, usTopoJSON.objects.states);
        
        // Create a mapping of state FIPS to state abbreviation
        // State FIPS codes: AL=01, AK=02, AZ=04, AR=05, CA=06, etc.
        const stateFipsToAbbr = {
            '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO', '09': 'CT', '10': 'DE',
            '11': 'DC', '12': 'FL', '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN', '19': 'IA',
            '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME', '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN',
            '28': 'MS', '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH', '34': 'NJ', '35': 'NM',
            '36': 'NY', '37': 'NC', '38': 'ND', '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI',
            '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT', '50': 'VT', '51': 'VA', '53': 'WA',
            '54': 'WV', '55': 'WI', '56': 'WY'
        };
        
        svg.append("g")
            .attr("class", "states")
            .selectAll("path")
            .data(states.features)
            .join("path")
            .attr("class", "state")
            .attr("d", path)
            .attr("data-fips", d => d.id)
            .attr("fill", d => {
                const stateAbbr = stateFipsToAbbr[d.id];
                return getStateColor(stateAbbr);
            })
            .attr("stroke", "#333")
            .attr("stroke-width", 1.5)
            .style("cursor", "pointer")
            .on("mouseover", function(event, d) {
                const stateAbbr = stateFipsToAbbr[d.id];
                const data = stateData[stateAbbr];
                
                let infoHTML = `<strong>Year:</strong> ${currentYear}<br><strong>State:</strong> ${data ? data.state_name : 'Unknown'}`;
                
                if (data) {
                    const winner = data.republican > data.democrat ? 'Republican' : 'Democrat';
                    const repPct = ((data.republican / data.total) * 100).toFixed(1);
                    const demPct = ((data.democrat / data.total) * 100).toFixed(1);
                    
                    infoHTML += `<br><strong>Winner:</strong> ${winner}`;
                    infoHTML += `<br><strong>Republican:</strong> ${data.republican.toLocaleString()} (${repPct}%)`;
                    infoHTML += `<br><strong>Democrat:</strong> ${data.democrat.toLocaleString()} (${demPct}%)`;
                    infoHTML += `<br><strong>Total Votes:</strong> ${data.total.toLocaleString()}`;
                } else {
                    infoHTML += `<br><em>No data available for ${currentYear}</em>`;
                }
                
                d3.select("#county-info").html(infoHTML);
                d3.select(this).attr("stroke", "#000").attr("stroke-width", 3);
            })
            .on("mouseout", function() {
                d3.select(this).attr("stroke", "#333").attr("stroke-width", 1.5);
            })
            .on("click", function(event, d) {
                event.stopPropagation();
                const stateFips = d.id;
                const stateAbbr = stateFipsToAbbr[stateFips];
                
                console.log(`State clicked in choropleth: ${stateFips} (${stateAbbr})`);
                
                // Switch to county view and zoom to this state
                currentView = 'county';
                document.getElementById('view-select').value = 'county';
                zoomToState(stateFips, stateAbbr);
            });
    }
}

function drawCircleMap(svg, path) {
    // Draw base map in light gray
    if (currentView === 'county') {
        const counties = topojson.feature(usTopoJSON, usTopoJSON.objects.counties);
        
        // Filter counties if zoomed to a specific state
        const countiesToRender = currentZoomedState 
            ? counties.features.filter(d => d.id.substring(0, 2) === currentZoomedState)
            : counties.features;
        
        svg.append("g")
            .attr("class", "counties-base")
            .selectAll("path")
            .data(countiesToRender)
            .join("path")
            .attr("d", path)
            .attr("fill", "#f0f0f0")
            .attr("stroke", "#ddd")
            .attr("stroke-width", 0.3)
            .style("cursor", "pointer")
            .on("click", function(event, d) {
                event.stopPropagation();
                if (!currentZoomedState) {
                    const fips = String(d.id).padStart(5, '0');
                    const stateFips = getStateFipsFromCounty(fips);
                    const stateAbbr = getStateAbbrFromFips(stateFips);
                    console.log(`Base map clicked in circle view: ${fips}, State: ${stateFips} (${stateAbbr})`);
                    zoomToState(stateFips, stateAbbr);
                }
            });
        
        // Draw circles for counties
        const radiusScale = d3.scaleSqrt()
            .domain([0, d3.max(Object.values(electionData), d => d.total)])
            .range([0, 30]);
        
        const circleData = countiesToRender
            .map(feature => {
                const fips = feature.id;
                const data = electionData[fips];
                const centroid = path.centroid(feature);
                
                // Apply demographic filter
                if (!countyPassesDemographicFilter(fips)) {
                    return null;
                }
                
                if (data && centroid[0] && centroid[1]) {
                    return {
                        fips: fips,
                        name: feature.properties.name,
                        centroid: centroid,
                        data: data
                    };
                }
                return null;
            })
            .filter(d => d !== null);
        
        svg.append("g")
            .attr("class", "circles")
            .selectAll("circle")
            .data(circleData)
            .join("circle")
            .attr("class", "vote-circle")
            .attr("cx", d => d.centroid[0])
            .attr("cy", d => d.centroid[1])
            .attr("r", d => radiusScale(d.data.total))
            .attr("fill", d => getCountyColor(d.fips))
            .attr("opacity", 0.8)
            .on("mouseover", function(event, d) {
                const data = d.data;
                const demo = demographicData[d.fips];
                const winner = data.republican > data.democrat ? 'Republican' : 'Democrat';
                const repPct = ((data.republican / data.total) * 100).toFixed(1);
                const demPct = ((data.democrat / data.total) * 100).toFixed(1);
                const margin = Math.abs(data.republican - data.democrat);
                const marginPct = ((margin / data.total) * 100).toFixed(1);
                
                let infoHTML = `<strong>Year:</strong> ${currentYear}<br><strong>County:</strong> ${d.name}<br><strong>FIPS Code:</strong> ${d.fips}`;
                infoHTML += `<br><strong>Winner:</strong> ${winner}`;
                infoHTML += `<br><strong>Margin:</strong> ${marginPct}%`;
                infoHTML += `<br><strong>Total Votes:</strong> ${data.total.toLocaleString()}`;
                infoHTML += `<br><strong>Republican:</strong> ${data.republican.toLocaleString()} (${repPct}%)`;
                infoHTML += `<br><strong>Democrat:</strong> ${data.democrat.toLocaleString()} (${demPct}%)`;
                
                // Add demographic information
                if (demo) {
                    infoHTML += `<br><br><strong>Demographics (2010):</strong>`;
                    infoHTML += `<br>White: ${demo.white.toFixed(1)}%`;
                    infoHTML += `<br>Black: ${demo.black.toFixed(1)}%`;
                    infoHTML += `<br>Hispanic: ${demo.hispanic.toFixed(1)}%`;
                    infoHTML += `<br>Asian: ${demo.asian.toFixed(1)}%`;
                    infoHTML += `<br>Native American: ${demo.native.toFixed(1)}%`;
                    infoHTML += `<br><br><strong>Education & Income:</strong>`;
                    infoHTML += `<br>Bachelor's+: ${demo.bachelors.toFixed(1)}%`;
                    infoHTML += `<br>Median Income: $${demo.median_household_income.toLocaleString()}`;
                }
                
                d3.select("#county-info").html(infoHTML);
                d3.select(this).attr("stroke-width", 2.5).attr("opacity", 1);
            })
            .on("mouseout", function() {
                d3.select(this).attr("stroke-width", 1).attr("opacity", 0.8);
            })
            .on("click", function(event, d) {
                event.stopPropagation();
                const fips = d.fips;
                const stateFips = getStateFipsFromCounty(fips);
                const stateAbbr = getStateAbbrFromFips(stateFips);
                
                console.log(`Circle clicked: ${fips}, State: ${stateFips} (${stateAbbr})`);
                
                // If not zoomed, zoom to the state
                if (!currentZoomedState) {
                    zoomToState(stateFips, stateAbbr);
                }
            });
            
    } else {
        // State view with circles
        const states = topojson.feature(usTopoJSON, usTopoJSON.objects.states);
        
        svg.append("g")
            .attr("class", "states-base")
            .selectAll("path")
            .data(states.features)
            .join("path")
            .attr("d", path)
            .attr("fill", "#f0f0f0")
            .attr("stroke", "#999")
            .attr("stroke-width", 1);
        
        const stateFipsToAbbr = {
            '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO', '09': 'CT', '10': 'DE',
            '11': 'DC', '12': 'FL', '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN', '19': 'IA',
            '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME', '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN',
            '28': 'MS', '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH', '34': 'NJ', '35': 'NM',
            '36': 'NY', '37': 'NC', '38': 'ND', '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI',
            '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT', '50': 'VT', '51': 'VA', '53': 'WA',
            '54': 'WV', '55': 'WI', '56': 'WY'
        };
        
        const radiusScale = d3.scaleSqrt()
            .domain([0, d3.max(Object.values(stateData), d => d.total)])
            .range([0, 50]);
        
        const circleData = states.features
            .map(feature => {
                const stateAbbr = stateFipsToAbbr[feature.id];
                const data = stateData[stateAbbr];
                const centroid = path.centroid(feature);
                
                if (data && centroid[0] && centroid[1]) {
                    return {
                        stateAbbr: stateAbbr,
                        name: data.state_name,
                        centroid: centroid,
                        data: data
                    };
                }
                return null;
            })
            .filter(d => d !== null);
        
        svg.append("g")
            .attr("class", "circles")
            .selectAll("circle")
            .data(circleData)
            .join("circle")
            .attr("class", "vote-circle")
            .attr("cx", d => d.centroid[0])
            .attr("cy", d => d.centroid[1])
            .attr("r", d => radiusScale(d.data.total))
            .attr("fill", d => getStateColor(d.stateAbbr))
            .attr("opacity", 0.8)
            .on("mouseover", function(event, d) {
                const data = d.data;
                const winner = data.republican > data.democrat ? 'Republican' : 'Democrat';
                const repPct = ((data.republican / data.total) * 100).toFixed(1);
                const demPct = ((data.democrat / data.total) * 100).toFixed(1);
                const margin = Math.abs(data.republican - data.democrat);
                const marginPct = ((margin / data.total) * 100).toFixed(1);
                
                let infoHTML = `<strong>Year:</strong> ${currentYear}<br><strong>State:</strong> ${d.name}`;
                infoHTML += `<br><strong>Winner:</strong> ${winner}`;
                infoHTML += `<br><strong>Margin:</strong> ${marginPct}%`;
                infoHTML += `<br><strong>Total Votes:</strong> ${data.total.toLocaleString()}`;
                infoHTML += `<br><strong>Republican:</strong> ${data.republican.toLocaleString()} (${repPct}%)`;
                infoHTML += `<br><strong>Democrat:</strong> ${data.democrat.toLocaleString()} (${demPct}%)`;
                
                d3.select("#county-info").html(infoHTML);
                d3.select(this).attr("stroke-width", 2.5).attr("opacity", 1);
            })
            .on("mouseout", function() {
                d3.select(this).attr("stroke-width", 1).attr("opacity", 0.8);
            });
    }
    
    // Draw state boundaries based on zoom state
    if (currentView === 'county' && currentZoomedState) {
        // When zoomed in county view, only draw the boundary of the zoomed state
        const states = topojson.feature(usTopoJSON, usTopoJSON.objects.states);
        const zoomedStateFeature = states.features.find(d => d.id === currentZoomedState);
        if (zoomedStateFeature) {
            svg.append("path")
                .datum(zoomedStateFeature)
                .attr("class", "state-boundary")
                .attr("d", path)
                .attr("fill", "none")
                .attr("stroke", "#666")
                .attr("stroke-width", 2)
                .attr("pointer-events", "none");
        }
    } else if (currentView === 'county') {
        // When not zoomed in county view, draw all state boundaries
        svg.append("path")
            .datum(topojson.mesh(usTopoJSON, usTopoJSON.objects.states, (a, b) => a !== b))
            .attr("class", "state-boundary")
            .attr("d", path)
            .attr("fill", "none")
            .attr("stroke", "#666")
            .attr("stroke-width", 1.5)
            .attr("pointer-events", "none");
    }
    
    // Draw outer borders (coastlines) - only when not zoomed
    if (!currentZoomedState) {
        svg.append("path")
            .datum(topojson.mesh(usTopoJSON, usTopoJSON.objects.states, (a, b) => a === b))
            .attr("class", "outer-boundary")
            .attr("d", path)
            .attr("fill", "none")
            .attr("stroke", "#333")
            .attr("stroke-width", 2)
            .attr("pointer-events", "none");
    }
}

function drawShiftMap(svg, path) {
    const hasPreviousData = Object.keys(previousElectionData).length > 0 || Object.keys(previousStateData).length > 0;
    
    if (currentView === 'county') {
        const counties = topojson.feature(usTopoJSON, usTopoJSON.objects.counties);
        
        // Filter counties if zoomed to a specific state
        const countiesToRender = currentZoomedState 
            ? counties.features.filter(d => d.id.substring(0, 2) === currentZoomedState)
            : counties.features;
        
        // Draw base map
        svg.append("g")
            .attr("class", "counties-base")
            .selectAll("path")
            .data(countiesToRender)
            .join("path")
            .attr("class", "region-base-shift")
            .attr("d", path)
            .style("cursor", "pointer")
            .on("click", function(event, d) {
                event.stopPropagation();
                if (!currentZoomedState) {
                    const fips = String(d.id).padStart(5, '0');
                    const stateFips = getStateFipsFromCounty(fips);
                    const stateAbbr = getStateAbbrFromFips(stateFips);
                    console.log(`Base map clicked in shift view: ${fips}, State: ${stateFips} (${stateAbbr})`);
                    zoomToState(stateFips, stateAbbr);
                }
            });
        
        if (!hasPreviousData) {
            // For 2000, just show gray map with a message
            svg.append("text")
                .attr("x", 480)
                .attr("y", 300)
                .attr("text-anchor", "middle")
                .attr("font-size", "20px")
                .attr("font-weight", "bold")
                .attr("fill", "#666")
                .text("No previous election data for comparison");
            return;
        }
        
        // Calculate shifts and draw arrows
        const arrowData = countiesToRender
            .map(feature => {
                const fips = feature.id;
                const currentData = electionData[fips];
                const previousData = previousElectionData[fips];
                const centroid = path.centroid(feature);
                
                // Apply demographic filter
                if (!countyPassesDemographicFilter(fips)) {
                    return null;
                }
                
                if (currentData && previousData && centroid[0] && centroid[1]) {
                    const currentMargin = ((currentData.democrat - currentData.republican) / currentData.total) * 100;
                    const previousMargin = ((previousData.democrat - previousData.republican) / previousData.total) * 100;
                    const shift = currentMargin - previousMargin;
                    
                    return {
                        fips: fips,
                        name: feature.properties.name,
                        centroid: centroid,
                        shift: shift,
                        currentData: currentData,
                        previousData: previousData
                    };
                }
                return null;
            })
            .filter(d => d !== null && Math.abs(d.shift) > 0.1); // Only show meaningful shifts
        
        drawArrows(svg, arrowData, 'county');
        
    } else {
        // State view
        const states = topojson.feature(usTopoJSON, usTopoJSON.objects.states);
        
        svg.append("g")
            .attr("class", "states-base")
            .selectAll("path")
            .data(states.features)
            .join("path")
            .attr("class", "region-base-shift")
            .attr("d", path);
        
        if (!hasPreviousData) {
            svg.append("text")
                .attr("x", 480)
                .attr("y", 300)
                .attr("text-anchor", "middle")
                .attr("font-size", "20px")
                .attr("font-weight", "bold")
                .attr("fill", "#666")
                .text("No previous election data for comparison");
            return;
        }
        
        const stateFipsToAbbr = {
            '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO', '09': 'CT', '10': 'DE',
            '11': 'DC', '12': 'FL', '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN', '19': 'IA',
            '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME', '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN',
            '28': 'MS', '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH', '34': 'NJ', '35': 'NM',
            '36': 'NY', '37': 'NC', '38': 'ND', '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI',
            '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT', '50': 'VT', '51': 'VA', '53': 'WA',
            '54': 'WV', '55': 'WI', '56': 'WY'
        };
        
        const arrowData = states.features
            .map(feature => {
                const stateAbbr = stateFipsToAbbr[feature.id];
                const currentData = stateData[stateAbbr];
                const previousData = previousStateData[stateAbbr];
                const centroid = path.centroid(feature);
                
                if (currentData && previousData && centroid[0] && centroid[1]) {
                    const currentMargin = ((currentData.democrat - currentData.republican) / currentData.total) * 100;
                    const previousMargin = ((previousData.democrat - previousData.republican) / previousData.total) * 100;
                    const shift = currentMargin - previousMargin;
                    
                    return {
                        stateAbbr: stateAbbr,
                        name: currentData.state_name,
                        centroid: centroid,
                        shift: shift,
                        currentData: currentData,
                        previousData: previousData
                    };
                }
                return null;
            })
            .filter(d => d !== null);
        
        drawArrows(svg, arrowData, 'state');
    }
    
    // Draw state boundaries
    svg.append("path")
        .datum(topojson.mesh(usTopoJSON, usTopoJSON.objects.states, (a, b) => a !== b))
        .attr("class", "state-boundary")
        .attr("d", path)
        .attr("fill", "none")
        .attr("stroke", "#666")
        .attr("stroke-width", 1.5);
    
    // Draw outer borders (coastlines)
    svg.append("path")
        .datum(topojson.mesh(usTopoJSON, usTopoJSON.objects.states, (a, b) => a === b))
        .attr("class", "outer-boundary")
        .attr("d", path)
        .attr("fill", "none")
        .attr("stroke", "#333")
        .attr("stroke-width", 2)
        .attr("pointer-events", "none");
}

function drawArrows(svg, arrowData, viewType) {
    // Create arrow marker definition
    const defs = svg.append("defs");
    
    // Blue arrow (Democrat shift) - smaller size
    defs.append("marker")
        .attr("id", "arrow-blue")
        .attr("viewBox", "0 0 10 10")
        .attr("refX", 8)
        .attr("refY", 5)
        .attr("markerWidth", 4)
        .attr("markerHeight", 4)
        .attr("orient", "auto")
        .append("path")
        .attr("d", "M 0 0 L 10 5 L 0 10 z")
        .attr("fill", "#1f77b4");
    
    // Red arrow (Republican shift) - smaller size
    defs.append("marker")
        .attr("id", "arrow-red")
        .attr("viewBox", "0 0 10 10")
        .attr("refX", 8)
        .attr("refY", 5)
        .attr("markerWidth", 4)
        .attr("markerHeight", 4)
        .attr("orient", "auto")
        .append("path")
        .attr("d", "M 0 0 L 10 5 L 0 10 z")
        .attr("fill", "#d62728");
    
    // Scale for arrow length based on shift magnitude
    const maxShift = d3.max(arrowData, d => Math.abs(d.shift));
    const lengthScale = d3.scaleLinear()
        .domain([0, maxShift])
        .range([0, viewType === 'state' ? 60 : 30]);
    
    svg.append("g")
        .attr("class", "arrows")
        .selectAll("line")
        .data(arrowData)
        .join("line")
        .attr("class", "shift-arrow")
        .attr("x1", d => d.centroid[0])
        .attr("y1", d => d.centroid[1])
        .attr("x2", d => {
            const length = lengthScale(Math.abs(d.shift));
            // Left for Democrat, right for Republican
            return d.centroid[0] + (d.shift > 0 ? -length : length);
        })
        .attr("y2", d => d.centroid[1])
        .attr("stroke", d => d.shift > 0 ? "#1f77b4" : "#d62728")
        .attr("marker-end", d => d.shift > 0 ? "url(#arrow-blue)" : "url(#arrow-red)")
        .attr("opacity", 0.8)
        .on("mouseover", function(event, d) {
            const currentMargin = ((d.currentData.democrat - d.currentData.republican) / d.currentData.total) * 100;
            const previousMargin = ((d.previousData.democrat - d.previousData.republican) / d.previousData.total) * 100;
            
            const shiftDirection = d.shift > 0 ? 'Democrat' : 'Republican';
            const shiftMagnitude = Math.abs(d.shift).toFixed(1);
            
            let infoHTML = `<strong>Year:</strong> ${currentYear}<br><strong>${viewType === 'state' ? 'State' : 'County'}:</strong> ${d.name}`;
            infoHTML += `<br><strong>Shift:</strong> ${shiftMagnitude}% toward ${shiftDirection}`;
            infoHTML += `<br><strong>${currentYear - 4} Margin:</strong> ${previousMargin > 0 ? 'D+' : 'R+'}${Math.abs(previousMargin).toFixed(1)}%`;
            infoHTML += `<br><strong>${currentYear} Margin:</strong> ${currentMargin > 0 ? 'D+' : 'R+'}${Math.abs(currentMargin).toFixed(1)}%`;
            
            d3.select("#county-info").html(infoHTML);
            d3.select(this).attr("stroke-width", 3).attr("opacity", 1);
        })
        .on("mouseout", function() {
            d3.select(this).attr("stroke-width", 2).attr("opacity", 0.8);
        })
        .on("click", function(event, d) {
            event.stopPropagation();
            if (viewType === 'county' && !currentZoomedState) {
                // If clicking on a county arrow and not zoomed, zoom to that state
                const fips = d.fips;
                const stateFips = getStateFipsFromCounty(fips);
                const stateAbbr = getStateAbbrFromFips(stateFips);
                console.log(`Arrow clicked in shift view (county): ${fips}, State: ${stateFips} (${stateAbbr})`);
                zoomToState(stateFips, stateAbbr);
            } else if (viewType === 'state') {
                // If clicking on a state arrow, switch to county view and zoom
                console.log(`Arrow clicked in shift view (state): ${d.stateAbbr}`);
                const states = topojson.feature(usTopoJSON, usTopoJSON.objects.states);
                const stateFeature = states.features.find(f => {
                    const stateFipsToAbbr = {
                        '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO', '09': 'CT', '10': 'DE',
                        '11': 'DC', '12': 'FL', '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN', '19': 'IA',
                        '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME', '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN',
                        '28': 'MS', '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH', '34': 'NJ', '35': 'NM',
                        '36': 'NY', '37': 'NC', '38': 'ND', '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI',
                        '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT', '50': 'VT', '51': 'VA', '53': 'WA',
                        '54': 'WV', '55': 'WI', '56': 'WY'
                    };
                    return stateFipsToAbbr[f.id] === d.stateAbbr;
                });
                
                if (stateFeature) {
                    currentView = 'county';
                    document.getElementById('view-select').value = 'county';
                    zoomToState(stateFeature.id, d.stateAbbr);
                }
            }
        });
}

// Helper function to get county data by FIPS code
function getCountyByFIPS(fips) {
    const county = d3.select(`[data-fips="${fips}"]`);
    return county.empty() ? null : county.datum();
}

function calculateNationalTotals() {
    // Calculate national vote totals for each year
    Object.keys(allElectionData).forEach(year => {
        const yearData = allElectionData[year];
        
        nationalData[year] = {
            republican: 0,
            democrat: 0,
            other: 0,
            total: 0
        };
        
        yearData.forEach(row => {
            const party = row.party;
            const votes = +row.candidatevotes;
            
            nationalData[year].total += votes;
            
            if (party === 'REPUBLICAN') {
                nationalData[year].republican += votes;
            } else if (party === 'DEMOCRAT') {
                nationalData[year].democrat += votes;
            } else {
                nationalData[year].other += votes;
            }
        });
    });
    
    console.log('National data calculated:', nationalData);
}

function createTimeSeriesChart() {
    const margin = {top: 30, right: 120, bottom: 50, left: 60};
    const width = 960 - margin.left - margin.right;
    const height = 300 - margin.top - margin.bottom;
    
    const svg = d3.select("#time-series-chart")
        .attr("viewBox", [0, 0, 960, 300])
        .attr("width", "100%")
        .attr("height", "100%");
    
    svg.selectAll("*").remove();
    
    const g = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Prepare data
    const years = Object.keys(nationalData).map(d => +d).sort((a, b) => a - b);
    
    const timeSeriesData = years.map(year => {
        const data = nationalData[year];
        return {
            year: year,
            republican: (data.republican / data.total) * 100,
            democrat: (data.democrat / data.total) * 100,
            other: (data.other / data.total) * 100
        };
    });
    
    console.log('Time series data:', timeSeriesData);
    
    // Set up scales
    const xScale = d3.scaleLinear()
        .domain(d3.extent(years))
        .range([0, width]);
    
    const yScale = d3.scaleLinear()
        .domain([0, 60])
        .range([height, 0]);
    
    // Add grid lines
    g.append("g")
        .attr("class", "grid")
        .call(d3.axisLeft(yScale)
            .tickSize(-width)
            .tickFormat("")
        );
    
    // Create axes
    const xAxis = d3.axisBottom(xScale)
        .tickFormat(d3.format("d"))
        .tickValues(years);
    
    const yAxis = d3.axisLeft(yScale)
        .tickFormat(d => d + "%");
    
    g.append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${height})`)
        .call(xAxis);
    
    g.append("g")
        .attr("class", "axis")
        .call(yAxis);
    
    // Add axis labels
    g.append("text")
        .attr("class", "axis-label")
        .attr("text-anchor", "middle")
        .attr("x", width / 2)
        .attr("y", height + 40)
        .text("Election Year");
    
    g.append("text")
        .attr("class", "axis-label")
        .attr("text-anchor", "middle")
        .attr("transform", "rotate(-90)")
        .attr("x", -height / 2)
        .attr("y", -45)
        .text("Vote Share (%)");
    
    // Create line generators
    const lineRepublican = d3.line()
        .x(d => xScale(d.year))
        .y(d => yScale(d.republican))
        .curve(d3.curveMonotoneX);
    
    const lineDemocrat = d3.line()
        .x(d => xScale(d.year))
        .y(d => yScale(d.democrat))
        .curve(d3.curveMonotoneX);
    
    const lineOther = d3.line()
        .x(d => xScale(d.year))
        .y(d => yScale(d.other))
        .curve(d3.curveMonotoneX);
    
    // Draw lines
    g.append("path")
        .datum(timeSeriesData)
        .attr("class", "line-republican")
        .attr("d", lineRepublican);
    
    g.append("path")
        .datum(timeSeriesData)
        .attr("class", "line-democrat")
        .attr("d", lineDemocrat);
    
    g.append("path")
        .datum(timeSeriesData)
        .attr("class", "line-other")
        .attr("d", lineOther);
    
    // Add dots for each data point
    g.selectAll(".dot-republican")
        .data(timeSeriesData)
        .join("circle")
        .attr("class", "dot-republican")
        .attr("cx", d => xScale(d.year))
        .attr("cy", d => yScale(d.republican))
        .attr("r", 5)
        .on("mouseover", function(event, d) {
            d3.select(this).attr("r", 7);
            showTooltip(event, d, 'Republican');
        })
        .on("mouseout", function() {
            d3.select(this).attr("r", 5);
            hideTooltip();
        })
        .on("click", function(event, d) {
            updateYearFromChart(d.year);
        });
    
    g.selectAll(".dot-democrat")
        .data(timeSeriesData)
        .join("circle")
        .attr("class", "dot-democrat")
        .attr("cx", d => xScale(d.year))
        .attr("cy", d => yScale(d.democrat))
        .attr("r", 5)
        .on("mouseover", function(event, d) {
            d3.select(this).attr("r", 7);
            showTooltip(event, d, 'Democrat');
        })
        .on("mouseout", function() {
            d3.select(this).attr("r", 5);
            hideTooltip();
        })
        .on("click", function(event, d) {
            updateYearFromChart(d.year);
        });
    
    g.selectAll(".dot-other")
        .data(timeSeriesData)
        .join("circle")
        .attr("class", "dot-other")
        .attr("cx", d => xScale(d.year))
        .attr("cy", d => yScale(d.other))
        .attr("r", 4)
        .on("mouseover", function(event, d) {
            d3.select(this).attr("r", 6);
            showTooltip(event, d, 'Other');
        })
        .on("mouseout", function() {
            d3.select(this).attr("r", 4);
            hideTooltip();
        })
        .on("click", function(event, d) {
            updateYearFromChart(d.year);
        });
    
    // Add current year marker (dashed vertical line)
    const yearMarker = g.append("line")
        .attr("class", "year-marker")
        .attr("x1", xScale(currentYear))
        .attr("x2", xScale(currentYear))
        .attr("y1", 0)
        .attr("y2", height)
        .style("stroke-dasharray", "5,5");
    
    // Store reference for updates on the DOM node
    const svgNode = svg.node();
    svgNode.yearMarker = yearMarker;
    svgNode.xScale = xScale;
    
    // Add legend
    const legend = g.append("g")
        .attr("class", "chart-legend")
        .attr("transform", `translate(${width + 15}, 20)`);
    
    const legendData = [
        { label: "Republican", color: "#d62728", class: "line-republican" },
        { label: "Democrat", color: "#1f77b4", class: "line-democrat" },
        { label: "Other", color: "#7f7f7f", class: "line-other" }
    ];
    
    const legendItems = legend.selectAll(".legend-item")
        .data(legendData)
        .join("g")
        .attr("class", "legend-item")
        .attr("transform", (d, i) => `translate(0, ${i * 25})`);
    
    legendItems.append("line")
        .attr("x1", 0)
        .attr("x2", 20)
        .attr("y1", 0)
        .attr("y2", 0)
        .attr("stroke", d => d.color)
        .attr("stroke-width", 3)
        .attr("stroke-dasharray", d => d.label === "Other" ? "5,5" : "0");
    
    legendItems.append("text")
        .attr("x", 25)
        .attr("y", 4)
        .text(d => d.label)
        .attr("class", "legend-label")
        .style("font-size", "13px");
}

function showTooltip(event, d, party) {
    const value = party === 'Republican' ? d.republican : 
                  party === 'Democrat' ? d.democrat : d.other;
    
    const tooltip = d3.select("#county-info");
    tooltip.html(`
        <strong>Year:</strong> ${d.year}<br>
        <strong>Party:</strong> ${party}<br>
        <strong>Vote Share:</strong> ${value.toFixed(2)}%<br>
        <em>Click to jump to this year</em>
    `);
}

function hideTooltip() {
    // Don't clear tooltip, keep it for map hover info
}

function updateYearFromChart(year) {
    currentYear = year;
    document.getElementById('year-slider').value = year;
    document.getElementById('year-slider-2').value = year;
    document.getElementById('year-display').textContent = year;
    document.getElementById('year-display-2').textContent = year;
    processYearData(year);
    updateMapView();
    updateYearMarker();
    updateScatterplot();
}

function updateYearMarker() {
    const svg = d3.select("#time-series-chart");
    const svgNode = svg.node();
    const yearMarker = svgNode.yearMarker;
    const xScale = svgNode.xScale;
    
    if (yearMarker && xScale) {
        yearMarker
            .transition()
            .duration(300)
            .attr("x1", xScale(currentYear))
            .attr("x2", xScale(currentYear));
    }
}

function createScatterplot() {
    const margin = {top: 30, right: 20, bottom: 60, left: 70};
    const width = 960 - margin.left - margin.right;
    const height = 500 - margin.top - margin.bottom;
    
    const svg = d3.select("#scatterplot-chart")
        .attr("viewBox", [0, 0, 960, 500])
        .attr("width", "100%")
        .attr("height", "100%");
    
    svg.selectAll("*").remove();
    
    const g = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Prepare data - use current year's election data
    const scatterData = Object.entries(electionData)
        .map(([fips, data]) => {
            const total = data.total;
            const demVotes = data.democrat;
            const demShare = (demVotes / total) * 100;
            
            // Use total votes as proxy for population/density
            // Counties with more votes tend to be more urban
            return {
                fips: fips,
                name: data.county_name,
                state: data.state,
                totalVotes: total,
                demShare: demShare,
                republican: data.republican,
                democrat: data.democrat,
                winner: data.republican > data.democrat ? 'Republican' : 'Democrat'
            };
        })
        .filter(d => d.totalVotes > 0 && !isNaN(d.demShare));
    
    console.log('Scatterplot data points:', scatterData.length);
    
    // Set up scales
    // Log scale for votes (urban vs rural proxy)
    const xScale = d3.scaleLog()
        .domain([d3.min(scatterData, d => d.totalVotes), d3.max(scatterData, d => d.totalVotes)])
        .range([0, width])
        .nice();
    
    const yScale = d3.scaleLinear()
        .domain([0, 100])
        .range([height, 0]);
    
    // Size scale for circles
    const sizeScale = d3.scaleSqrt()
        .domain([0, d3.max(scatterData, d => d.totalVotes)])
        .range([2, 15]);
    
    // Add grid lines
    g.append("g")
        .attr("class", "grid")
        .attr("opacity", 0.1)
        .call(d3.axisLeft(yScale)
            .tickSize(-width)
            .tickFormat("")
        );
    
    g.append("g")
        .attr("class", "grid")
        .attr("opacity", 0.1)
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(xScale)
            .tickSize(-height)
            .tickFormat("")
        );
    
    // Create axes
    const xAxis = d3.axisBottom(xScale)
        .tickValues([100, 1000, 10000, 100000, 1000000, 5000000])
        .tickFormat(d => {
            if (d >= 1000000) return (d / 1000000).toFixed(1) + "M";
            if (d >= 1000) return (d / 1000).toFixed(0) + "K";
            return d;
        });
    
    const yAxis = d3.axisLeft(yScale)
        .tickFormat(d => d + "%");
    
    g.append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${height})`)
        .call(xAxis)
        .selectAll("text")
        .style("text-anchor", "end")
        .style("font-size", "11px")
        .attr("dx", "-.8em")
        .attr("dy", ".15em")
        .attr("transform", "rotate(-45)");
    
    g.append("g")
        .attr("class", "axis")
        .call(yAxis);
    
    // Add title with current year
    g.append("text")
        .attr("class", "scatter-year-title")
        .attr("x", width / 2)
        .attr("y", -10)
        .attr("text-anchor", "middle")
        .style("font-size", "14px")
        .style("font-weight", "600")
        .text(`Urban vs Rural Voting (${currentYear})`);
    
    // Add axis labels
    g.append("text")
        .attr("class", "axis-label")
        .attr("text-anchor", "middle")
        .attr("x", width / 2)
        .attr("y", height + 45)
        .style("font-size", "13px")
        .style("font-weight", "600")
        .text("Total Votes (Log Scale) - Proxy for Urban/Rural");
    
    g.append("text")
        .attr("class", "axis-label")
        .attr("text-anchor", "middle")
        .attr("transform", "rotate(-90)")
        .attr("x", -height / 2)
        .attr("y", -50)
        .style("font-size", "13px")
        .style("font-weight", "600")
        .text("Democratic Vote Share (%)");
    
    // Add reference line at 50%
    g.append("line")
        .attr("x1", 0)
        .attr("x2", width)
        .attr("y1", yScale(50))
        .attr("y2", yScale(50))
        .attr("stroke", "#999")
        .attr("stroke-width", 1)
        .attr("stroke-dasharray", "5,5")
        .attr("opacity", 0.5);
    
    g.append("text")
        .attr("x", width - 5)
        .attr("y", yScale(50) - 5)
        .attr("text-anchor", "end")
        .style("font-size", "11px")
        .style("fill", "#666")
        .text("50% (Even Split)");
    
    // Draw scatter dots
    const dots = g.append("g")
        .attr("class", "scatter-dots")
        .selectAll("circle")
        .data(scatterData)
        .join("circle")
        .attr("class", "scatter-dot")
        .attr("cx", d => xScale(d.totalVotes))
        .attr("cy", d => yScale(d.demShare))
        .attr("r", d => sizeScale(d.totalVotes))
        .attr("fill", d => d.winner === 'Democrat' ? "#1f77b4" : "#d62728")
        .on("mouseover", function(event, d) {
            d3.select(this)
                .attr("opacity", 1)
                .attr("stroke-width", 2)
                .attr("stroke", "#000");
            
            const repPct = ((d.republican / d.totalVotes) * 100).toFixed(1);
            const demPct = ((d.democrat / d.totalVotes) * 100).toFixed(1);
            const margin = Math.abs(d.demShare - 50).toFixed(1);
            
            d3.select("#county-info").html(`
                <strong>Year:</strong> ${currentYear}<br>
                <strong>County:</strong> ${d.name}, ${d.state}<br>
                <strong>Total Votes:</strong> ${d.totalVotes.toLocaleString()}<br>
                <strong>Winner:</strong> ${d.winner}<br>
                <strong>Democratic:</strong> ${d.democrat.toLocaleString()} (${demPct}%)<br>
                <strong>Republican:</strong> ${d.republican.toLocaleString()} (${repPct}%)<br>
                <strong>Margin from 50%:</strong> ${margin}%
            `);
        })
        .on("mouseout", function() {
            d3.select(this)
                .attr("opacity", 0.7)
                .attr("stroke-width", 1)
                .attr("stroke", "#fff");
        });
    
    // Add legend
    const legend = g.append("g")
        .attr("class", "chart-legend")
        .attr("transform", `translate(${width - 150}, 10)`);
    
    legend.append("text")
        .attr("x", 0)
        .attr("y", 0)
        .attr("class", "legend-label")
        .style("font-size", "13px")
        .style("font-weight", "600")
        .text("Winner:");
    
    const legendItems = [
        { label: "Democrat", color: "#1f77b4" },
        { label: "Republican", color: "#d62728" }
    ];
    
    const legendItem = legend.selectAll(".legend-item")
        .data(legendItems)
        .join("g")
        .attr("class", "legend-item")
        .attr("transform", (d, i) => `translate(0, ${(i + 1) * 20})`);
    
    legendItem.append("circle")
        .attr("cx", 5)
        .attr("cy", 0)
        .attr("r", 6)
        .attr("fill", d => d.color)
        .attr("stroke", "#fff")
        .attr("stroke-width", 1);
    
    legendItem.append("text")
        .attr("x", 15)
        .attr("y", 4)
        .text(d => d.label)
        .attr("class", "legend-label")
        .style("font-size", "12px");
    
    // Add note about size
    legend.append("text")
        .attr("x", 0)
        .attr("y", 60)
        .attr("class", "legend-note")
        .style("font-size", "11px")
        .style("font-style", "italic")
        .text("Size = Population");
    
    // Store references for updates on the DOM node
    const svgNode = svg.node();
    svgNode.scatterG = g;
    svgNode.xScale = xScale;
    svgNode.yScale = yScale;
    svgNode.sizeScale = sizeScale;
}

function updateScatterplot() {
    const svg = d3.select("#scatterplot-chart");
    const svgNode = svg.node();
    const g = svgNode.scatterG;
    const xScale = svgNode.xScale;
    const yScale = svgNode.yScale;
    const sizeScale = svgNode.sizeScale;
    
    if (!g || !xScale || !yScale) return;
    
    // Prepare updated data
    const scatterData = Object.entries(electionData)
        .map(([fips, data]) => {
            const total = data.total;
            const demVotes = data.democrat;
            const demShare = (demVotes / total) * 100;
            
            return {
                fips: fips,
                name: data.county_name,
                state: data.state,
                totalVotes: total,
                demShare: demShare,
                republican: data.republican,
                democrat: data.democrat,
                winner: data.republican > data.democrat ? 'Republican' : 'Democrat'
            };
        })
        .filter(d => d.totalVotes > 0 && !isNaN(d.demShare));
    
    // Update scales domain
    xScale.domain([d3.min(scatterData, d => d.totalVotes), d3.max(scatterData, d => d.totalVotes)]).nice();
    sizeScale.domain([0, d3.max(scatterData, d => d.totalVotes)]);
    
    // Update axes
    const xAxis = d3.axisBottom(xScale)
        .tickValues([100, 1000, 10000, 100000, 1000000, 5000000])
        .tickFormat(d => {
            if (d >= 1000000) return (d / 1000000).toFixed(1) + "M";
            if (d >= 1000) return (d / 1000).toFixed(0) + "K";
            return d;
        });
    
    g.select(".axis")
        .transition()
        .duration(500)
        .call(xAxis)
        .selectAll("text")
        .style("text-anchor", "end")
        .style("font-size", "11px")
        .attr("dx", "-.8em")
        .attr("dy", ".15em")
        .attr("transform", "rotate(-45)");
    
    // Update year in title
    g.select(".scatter-year-title")
        .text(`Urban vs Rural Voting (${currentYear})`);
    
    // Update dots
    const dots = g.select(".scatter-dots")
        .selectAll("circle")
        .data(scatterData, d => d.fips);
    
    dots.exit()
        .transition()
        .duration(300)
        .attr("r", 0)
        .remove();
    
    dots.enter()
        .append("circle")
        .attr("class", "scatter-dot")
        .attr("cx", d => xScale(d.totalVotes))
        .attr("cy", d => yScale(d.demShare))
        .attr("r", 0)
        .attr("fill", d => d.winner === 'Democrat' ? "#1f77b4" : "#d62728")
        .on("mouseover", function(event, d) {
            d3.select(this)
                .attr("opacity", 1)
                .attr("stroke-width", 2)
                .attr("stroke", "#000");
            
            const repPct = ((d.republican / d.totalVotes) * 100).toFixed(1);
            const demPct = ((d.democrat / d.totalVotes) * 100).toFixed(1);
            const margin = Math.abs(d.demShare - 50).toFixed(1);
            
            d3.select("#county-info").html(`
                <strong>Year:</strong> ${currentYear}<br>
                <strong>County:</strong> ${d.name}, ${d.state}<br>
                <strong>Total Votes:</strong> ${d.totalVotes.toLocaleString()}<br>
                <strong>Winner:</strong> ${d.winner}<br>
                <strong>Democratic:</strong> ${d.democrat.toLocaleString()} (${demPct}%)<br>
                <strong>Republican:</strong> ${d.republican.toLocaleString()} (${repPct}%)<br>
                <strong>Margin from 50%:</strong> ${margin}%
            `);
        })
        .on("mouseout", function() {
            d3.select(this)
                .attr("opacity", 0.7)
                .attr("stroke-width", 1)
                .attr("stroke", "#fff");
        })
        .merge(dots)
        .transition()
        .duration(500)
        .attr("cx", d => xScale(d.totalVotes))
        .attr("cy", d => yScale(d.demShare))
        .attr("r", d => sizeScale(d.totalVotes))
        .attr("fill", d => d.winner === 'Democrat' ? "#1f77b4" : "#d62728");
}

function createVolatilityChart() {
    const margin = {top: 30, right: 20, bottom: 100, left: 200};
    const width = 960 - margin.left - margin.right;
    const height = 600 - margin.top - margin.bottom;
    
    const svg = d3.select("#volatility-chart")
        .attr("viewBox", [0, 0, 960, 600])
        .attr("width", "100%")
        .attr("height", "100%");
    
    svg.selectAll("*").remove();
    
    const g = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Calculate volatility for each state
    const years = Object.keys(allElectionData).map(d => +d).sort((a, b) => a - b);
    const stateVolatility = {};
    
    // First, calculate margins for each state in each year
    const stateMargins = {};
    years.forEach(year => {
        const yearData = allElectionData[year.toString()];
        const stateVotes = {};
        
        yearData.forEach(row => {
            const state = row.state_po;
            const party = row.party;
            const votes = +row.candidatevotes;
            
            if (!stateVotes[state]) {
                stateVotes[state] = { republican: 0, democrat: 0, total: 0 };
            }
            
            stateVotes[state].total += votes;
            if (party === 'REPUBLICAN') {
                stateVotes[state].republican += votes;
            } else if (party === 'DEMOCRAT') {
                stateVotes[state].democrat += votes;
            }
        });
        
        stateMargins[year] = {};
        Object.entries(stateVotes).forEach(([state, votes]) => {
            // Calculate Democratic margin (positive = Dem win, negative = Rep win)
            const demMargin = ((votes.democrat - votes.republican) / votes.total) * 100;
            stateMargins[year][state] = demMargin;
        });
    });
    
    // Calculate average absolute shift for each state
    Object.keys(stateMargins[years[0]]).forEach(state => {
        const shifts = [];
        for (let i = 1; i < years.length; i++) {
            const prevMargin = stateMargins[years[i-1]][state];
            const currMargin = stateMargins[years[i]][state];
            if (prevMargin !== undefined && currMargin !== undefined) {
                shifts.push(Math.abs(currMargin - prevMargin));
            }
        }
        if (shifts.length > 0) {
            stateVolatility[state] = {
                avgShift: d3.mean(shifts),
                maxShift: d3.max(shifts),
                shifts: shifts
            };
        }
    });
    
    // Convert to array and sort by average shift
    const volatilityData = Object.entries(stateVolatility)
        .map(([state, data]) => ({
            state: state,
            avgShift: data.avgShift,
            maxShift: data.maxShift,
            shifts: data.shifts
        }))
        .sort((a, b) => b.avgShift - a.avgShift);
    
    console.log('State volatility data:', volatilityData);
    
    // Set up scales
    const xScale = d3.scaleLinear()
        .domain([0, d3.max(volatilityData, d => d.avgShift)])
        .range([0, width])
        .nice();
    
    const yScale = d3.scaleBand()
        .domain(volatilityData.map(d => d.state))
        .range([0, height])
        .padding(0.2);
    
    // Color scale based on volatility
    const colorScale = d3.scaleSequential(d3.interpolateYlOrRd)
        .domain([0, d3.max(volatilityData, d => d.avgShift)]);
    
    // Create axes
    const xAxis = d3.axisBottom(xScale)
        .tickFormat(d => d.toFixed(1) + "%");
    
    const yAxis = d3.axisLeft(yScale);
    
    g.append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${height})`)
        .call(xAxis);
    
    g.append("g")
        .attr("class", "axis")
        .call(yAxis)
        .selectAll("text")
        .style("font-size", "9px");
    
    // Add axis label
    g.append("text")
        .attr("class", "axis-label")
        .attr("text-anchor", "middle")
        .attr("x", width / 2)
        .attr("y", height + 40)
        .style("font-size", "13px")
        .style("font-weight", "600")
        .text("Average Shift Between Elections (%)");
    
    // Draw bars
    g.selectAll(".volatility-bar")
        .data(volatilityData)
        .join("rect")
        .attr("class", "volatility-bar")
        .attr("x", 0)
        .attr("y", d => yScale(d.state))
        .attr("width", d => xScale(d.avgShift))
        .attr("height", yScale.bandwidth())
        .attr("fill", d => colorScale(d.avgShift))
        .on("mouseover", function(event, d) {
            d3.select(this).attr("opacity", 1).attr("stroke", "#000").attr("stroke-width", 1);
            
            const shiftsText = d.shifts.map((s, i) => 
                `${years[i]} → ${years[i+1]}: ${s.toFixed(2)}%`
            ).join('<br>');
            
            d3.select("#county-info").html(`
                <strong>State:</strong> ${d.state}<br>
                <strong>Average Shift:</strong> ${d.avgShift.toFixed(2)}%<br>
                <strong>Maximum Shift:</strong> ${d.maxShift.toFixed(2)}%<br>
                <strong>Shifts by Election:</strong><br>
                <div style="font-size: 0.9em; margin-top: 5px;">${shiftsText}</div>
            `);
        })
        .on("mouseout", function() {
            d3.select(this).attr("opacity", 0.8).attr("stroke", "none");
        });
    
    // Add value labels on bars
    g.selectAll(".bar-label")
        .data(volatilityData)
        .join("text")
        .attr("class", "bar-label legend-label")
        .attr("x", d => xScale(d.avgShift) + 5)
        .attr("y", d => yScale(d.state) + yScale.bandwidth() / 2)
        .attr("dy", "0.35em")
        .style("font-size", "10px")
        .text(d => d.avgShift.toFixed(1) + "%");
    
    // Add note about top swing states
    const topSwingStates = volatilityData.slice(0, 10).map(d => d.state).join(', ');
    g.append("text")
        .attr("x", width / 2)
        .attr("y", -10)
        .attr("text-anchor", "middle")
        .attr("class", "legend-note")
        .style("font-size", "12px")
        .style("font-style", "italic")
        .text(`Most volatile: ${topSwingStates}`);
}

function createSwingStatesChart() {
    const margin = {top: 30, right: 150, bottom: 50, left: 60};
    const width = 960 - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;
    
    const svg = d3.select("#swing-states-chart")
        .attr("viewBox", [0, 0, 960, 400])
        .attr("width", "100%")
        .attr("height", "100%");
    
    svg.selectAll("*").remove();
    
    const g = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Define key swing states to track
    const swingStates = ['PA', 'MI', 'WI', 'AZ', 'GA', 'NV', 'NC', 'FL', 'OH'];
    const years = Object.keys(allElectionData).map(d => +d).sort((a, b) => a - b);
    
    // Calculate margins for swing states over time
    const swingStateData = {};
    
    years.forEach(year => {
        const yearData = allElectionData[year.toString()];
        const stateVotes = {};
        
        yearData.forEach(row => {
            const state = row.state_po;
            if (!swingStates.includes(state)) return;
            
            const party = row.party;
            const votes = +row.candidatevotes;
            
            if (!stateVotes[state]) {
                stateVotes[state] = { republican: 0, democrat: 0, total: 0 };
            }
            
            stateVotes[state].total += votes;
            if (party === 'REPUBLICAN') {
                stateVotes[state].republican += votes;
            } else if (party === 'DEMOCRAT') {
                stateVotes[state].democrat += votes;
            }
        });
        
        Object.entries(stateVotes).forEach(([state, votes]) => {
            if (!swingStateData[state]) {
                swingStateData[state] = [];
            }
            // Calculate Democratic margin (positive = Dem win, negative = Rep win)
            const demMargin = ((votes.democrat - votes.republican) / votes.total) * 100;
            swingStateData[state].push({
                year: year,
                margin: demMargin,
                winner: demMargin > 0 ? 'Democrat' : 'Republican'
            });
        });
    });
    
    console.log('Swing state data:', swingStateData);
    
    // Set up scales
    const xScale = d3.scaleLinear()
        .domain(d3.extent(years))
        .range([0, width]);
    
    const yScale = d3.scaleLinear()
        .domain([-20, 20])  // -20% to +20% margin
        .range([height, 0]);
    
    // Color scale for states
    const colorScale = d3.scaleOrdinal(d3.schemeTableau10)
        .domain(swingStates);
    
    // Add grid lines
    g.append("g")
        .attr("class", "grid")
        .attr("opacity", 0.1)
        .call(d3.axisLeft(yScale)
            .tickSize(-width)
            .tickFormat("")
        );
    
    // Create axes
    const xAxis = d3.axisBottom(xScale)
        .tickFormat(d3.format("d"))
        .tickValues(years);
    
    const yAxis = d3.axisLeft(yScale)
        .tickFormat(d => {
            if (d > 0) return "D+" + d + "%";
            if (d < 0) return "R+" + Math.abs(d) + "%";
            return "Even";
        });
    
    g.append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${height})`)
        .call(xAxis);
    
    g.append("g")
        .attr("class", "axis")
        .call(yAxis);
    
    // Add axis labels
    g.append("text")
        .attr("class", "axis-label")
        .attr("text-anchor", "middle")
        .attr("x", width / 2)
        .attr("y", height + 40)
        .style("font-size", "13px")
        .style("font-weight", "600")
        .text("Election Year");
    
    g.append("text")
        .attr("class", "axis-label")
        .attr("text-anchor", "middle")
        .attr("transform", "rotate(-90)")
        .attr("x", -height / 2)
        .attr("y", -45)
        .style("font-size", "13px")
        .style("font-weight", "600")
        .text("Democratic Margin");
    
    // Add zero line
    g.append("line")
        .attr("x1", 0)
        .attr("x2", width)
        .attr("y1", yScale(0))
        .attr("y2", yScale(0))
        .attr("stroke", "#333")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "5,5")
        .attr("opacity", 0.5);
    
    // Republican zone label
    g.append("text")
        .attr("x", width - 5)
        .attr("y", yScale(-15))
        .attr("text-anchor", "end")
        .style("font-size", "11px")
        .style("fill", "#d62728")
        .style("font-weight", "600")
        .text("← Republican");
    
    // Democrat zone label
    g.append("text")
        .attr("x", width - 5)
        .attr("y", yScale(15))
        .attr("text-anchor", "end")
        .style("font-size", "11px")
        .style("fill", "#1f77b4")
        .style("font-weight", "600")
        .text("← Democrat");
    
    // Create line generator
    const line = d3.line()
        .x(d => xScale(d.year))
        .y(d => yScale(d.margin))
        .curve(d3.curveMonotoneX);
    
    // Draw lines for each state
    Object.entries(swingStateData).forEach(([state, data]) => {
        g.append("path")
            .datum(data)
            .attr("class", "swing-state-line")
            .attr("d", line)
            .attr("stroke", colorScale(state))
            .attr("data-state", state)
            .on("mouseover", function(event) {
                // Highlight this line
                d3.selectAll(".swing-state-line").attr("opacity", 0.2);
                d3.select(this).attr("opacity", 1).attr("stroke-width", 4);
                
                // Highlight dots
                d3.selectAll(".swing-state-dot").attr("opacity", 0.2);
                d3.selectAll(`.swing-state-dot[data-state="${state}"]`).attr("opacity", 1);
                
                // Show info
                const latestData = data[data.length - 1];
                d3.select("#county-info").html(`
                    <strong>State:</strong> ${state}<br>
                    <strong>Latest (${latestData.year}):</strong> ${latestData.winner}<br>
                    <strong>Margin:</strong> ${Math.abs(latestData.margin).toFixed(2)}%<br>
                    <em>Hover over dots for year-specific data</em>
                `);
            })
            .on("mouseout", function() {
                d3.selectAll(".swing-state-line").attr("opacity", 0.8).attr("stroke-width", 2.5);
                d3.selectAll(".swing-state-dot").attr("opacity", 1);
            });
        
        // Draw dots for each data point
        g.selectAll(`.dot-${state}`)
            .data(data)
            .join("circle")
            .attr("class", "swing-state-dot")
            .attr("data-state", state)
            .attr("cx", d => xScale(d.year))
            .attr("cy", d => yScale(d.margin))
            .attr("r", 4)
            .attr("fill", colorScale(state))
            .on("mouseover", function(event, d) {
                d3.select(this).attr("r", 6);
                
                d3.select("#county-info").html(`
                    <strong>State:</strong> ${state}<br>
                    <strong>Year:</strong> ${d.year}<br>
                    <strong>Winner:</strong> ${d.winner}<br>
                    <strong>Margin:</strong> ${Math.abs(d.margin).toFixed(2)}%<br>
                    <strong>Direction:</strong> ${d.margin > 0 ? 'D+' : 'R+'}${Math.abs(d.margin).toFixed(2)}%
                `);
            })
            .on("mouseout", function() {
                d3.select(this).attr("r", 4);
            });
    });
    
    // Add legend
    const legend = g.append("g")
        .attr("class", "chart-legend")
        .attr("transform", `translate(${width + 15}, 0)`);
    
    legend.append("text")
        .attr("x", 0)
        .attr("y", 0)
        .attr("class", "legend-label")
        .style("font-size", "13px")
        .style("font-weight", "600")
        .text("States:");
    
    const legendItems = legend.selectAll(".legend-item")
        .data(swingStates)
        .join("g")
        .attr("class", "legend-item")
        .attr("transform", (d, i) => `translate(0, ${(i + 1) * 20})`)
        .style("cursor", "pointer")
        .on("mouseover", function(event, state) {
            d3.selectAll(".swing-state-line").attr("opacity", 0.2);
            d3.select(`.swing-state-line[data-state="${state}"]`).attr("opacity", 1).attr("stroke-width", 4);
            d3.selectAll(".swing-state-dot").attr("opacity", 0.2);
            d3.selectAll(`.swing-state-dot[data-state="${state}"]`).attr("opacity", 1);
        })
        .on("mouseout", function() {
            d3.selectAll(".swing-state-line").attr("opacity", 0.8).attr("stroke-width", 2.5);
            d3.selectAll(".swing-state-dot").attr("opacity", 1);
        });
    
    legendItems.append("line")
        .attr("x1", 0)
        .attr("x2", 20)
        .attr("y1", 0)
        .attr("y2", 0)
        .attr("stroke", d => colorScale(d))
        .attr("stroke-width", 3);
    
    legendItems.append("text")
        .attr("x", 25)
        .attr("y", 4)
        .text(d => d)
        .attr("class", "legend-label")
        .style("font-size", "12px");
}

function drawElectoralCartogram(svg) {
    const width = 960;
    const height = 600;
    const circleRadius = 7;
    const cellSize = 75; // Space between grid positions
    const offsetX = 30;
    const offsetY = 50;
    
    console.log('Drawing electoral cartogram');
    
    // Create container group
    const g = svg.append("g")
        .attr("class", "electoral-cartogram");
    
    // Prepare data for each state
    const stateElectoralData = Object.keys(electoralVotes)
        .filter(state => stateData[state] && stateGridPositions[state])
        .map(state => {
            const votes = stateData[state];
            const evCount = electoralVotes[state];
            const pos = stateGridPositions[state];
            
            // Determine winner
            const winner = votes.republican > votes.democrat ? 'Republican' : 'Democrat';
            const color = winner === 'Republican' ? '#d62728' : '#1f77b4';
            
            // Calculate margin for intensity
            const margin = Math.abs(votes.republican - votes.democrat) / votes.total;
            const intensity = Math.min(margin * 2, 1);
            const finalColor = winner === 'Republican' 
                ? d3.interpolateReds(0.4 + intensity * 0.5)
                : d3.interpolateBlues(0.4 + intensity * 0.5);
            
            return {
                state: state,
                evCount: evCount,
                gridX: pos.x,
                gridY: pos.y,
                winner: winner,
                color: finalColor,
                votes: votes
            };
        });
    
    console.log('Electoral data:', stateElectoralData);
    
    // Create groups for each state
    const stateGroups = g.selectAll(".state-electoral-group")
        .data(stateElectoralData)
        .join("g")
        .attr("class", "state-electoral-group")
        .attr("transform", d => `translate(${offsetX + d.gridX * cellSize}, ${offsetY + d.gridY * cellSize})`);
    
    // For each state, create circles arranged in a compact grid
    stateGroups.each(function(stateData) {
        const group = d3.select(this);
        const evCount = stateData.evCount;
        
        // Calculate how to arrange the circles (try to make it squarish)
        const cols = Math.ceil(Math.sqrt(evCount));
        const rows = Math.ceil(evCount / cols);
        
        // Tighter spacing between circles
        const spacing = circleRadius * 2 + 1;
        
        // Create circles for each electoral vote
        const circles = [];
        for (let i = 0; i < evCount; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            circles.push({
                x: (col - (cols - 1) / 2) * spacing,
                y: (row - (rows - 1) / 2) * spacing,
                index: i
            });
        }
        
        // Draw the circles
        group.selectAll("circle")
            .data(circles)
            .join("circle")
            .attr("class", "electoral-circle")
            .attr("cx", d => d.x)
            .attr("cy", d => d.y)
            .attr("r", circleRadius)
            .attr("fill", stateData.color)
            .on("mouseover", function(event) {
                // Highlight all circles in this state
                group.selectAll("circle")
                    .attr("stroke", "#000")
                    .attr("stroke-width", 3);
                
                const votes = stateData.votes;
                const repPct = ((votes.republican / votes.total) * 100).toFixed(1);
                const demPct = ((votes.democrat / votes.total) * 100).toFixed(1);
                const margin = Math.abs(repPct - demPct).toFixed(1);
                
                d3.select("#county-info").html(`
                    <strong>Year:</strong> ${currentYear}<br>
                    <strong>State:</strong> ${stateData.state}<br>
                    <strong>Electoral Votes:</strong> ${stateData.evCount}<br>
                    <strong>Winner:</strong> ${stateData.winner}<br>
                    <strong>Margin:</strong> ${margin}%<br>
                    <strong>Republican:</strong> ${votes.republican.toLocaleString()} (${repPct}%)<br>
                    <strong>Democrat:</strong> ${votes.democrat.toLocaleString()} (${demPct}%)<br>
                    <strong>Total Votes:</strong> ${votes.total.toLocaleString()}
                `);
            })
            .on("mouseout", function() {
                group.selectAll("circle")
                    .attr("stroke", "#fff")
                    .attr("stroke-width", 1.5);
            });
        
        // Add state label below the circles
        const labelY = (rows / 2) * spacing + 18;
        group.append("text")
            .attr("class", "state-label-electoral")
            .attr("x", 0)
            .attr("y", labelY)
            .text(stateData.state);
        
        // Add electoral vote count (only for states with more votes)
        if (evCount > 6) {
            group.append("text")
                .attr("class", "electoral-count")
                .attr("x", 0)
                .attr("y", 0)
                .attr("dy", "0.35em")
                .style("stroke", "#000")
                .style("stroke-width", "3px")
                .style("paint-order", "stroke")
                .text(evCount);
        }
    });
    
    // Add legend
    const legend = svg.append("g")
        .attr("class", "electoral-legend")
        .attr("transform", `translate(${width - 180}, 40)`);
    
    legend.append("text")
        .attr("x", 0)
        .attr("y", 0)
        .attr("class", "legend-label")
        .style("font-size", "14px")
        .style("font-weight", "600")
        .text("Electoral Votes");
    
    legend.append("text")
        .attr("x", 0)
        .attr("y", 25)
        .attr("class", "legend-note")
        .style("font-size", "12px")
        .text("Each circle = 1 vote");
    
    const legendItems = [
        { label: "Republican", color: "#d62728" },
        { label: "Democrat", color: "#1f77b4" }
    ];
    
    const legendItem = legend.selectAll(".legend-item")
        .data(legendItems)
        .join("g")
        .attr("class", "legend-item")
        .attr("transform", (d, i) => `translate(0, ${50 + i * 25})`);
    
    legendItem.append("circle")
        .attr("cx", 8)
        .attr("cy", 0)
        .attr("r", 8)
        .attr("fill", d => d.color)
        .attr("stroke", "#fff")
        .attr("stroke-width", 1.5);
    
    legendItem.append("text")
        .attr("x", 25)
        .attr("y", 4)
        .text(d => d.label)
        .attr("class", "legend-label")
        .style("font-size", "12px");
    
    // Add total count
    const totalRepublican = stateElectoralData
        .filter(d => d.winner === 'Republican')
        .reduce((sum, d) => sum + d.evCount, 0);
    
    const totalDemocrat = stateElectoralData
        .filter(d => d.winner === 'Democrat')
        .reduce((sum, d) => sum + d.evCount, 0);
    
    legend.append("text")
        .attr("x", 0)
        .attr("y", 120)
        .attr("class", "legend-label")
        .style("font-size", "13px")
        .style("font-weight", "600")
        .text(`Total ${currentYear}:`);
    
    legend.append("text")
        .attr("x", 0)
        .attr("y", 140)
        .style("font-size", "12px")
        .style("fill", "#d62728")
        .text(`R: ${totalRepublican}`);
    
    legend.append("text")
        .attr("x", 0)
        .attr("y", 160)
        .style("font-size", "12px")
        .style("fill", "#1f77b4")
        .text(`D: ${totalDemocrat}`);
    
    legend.append("text")
        .attr("x", 0)
        .attr("y", 180)
        .attr("class", "legend-note")
        .style("font-size", "11px")
        .text(`(270 to win)`);
}

// Tab Navigation Setup
function setupTabNavigation() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const chartPanels = document.querySelectorAll('.chart-panel');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all tabs and panels
            tabButtons.forEach(btn => btn.classList.remove('active'));
            chartPanels.forEach(panel => panel.classList.remove('active'));
            
            // Add active class to clicked tab
            button.classList.add('active');
            
            // Show corresponding panel
            const tabName = button.dataset.tab;
            const activePanel = document.getElementById(`${tabName}-container`);
            if (activePanel) {
                activePanel.classList.add('active');
            }
        });
    });
}

// View Toggle Setup (Tab vs Grid)
function setupViewToggle() {
    const tabViewBtn = document.getElementById('tab-view-btn');
    const gridViewBtn = document.getElementById('grid-view-btn');
    const chartsContainer = document.getElementById('charts-container');
    const tabNavigation = document.querySelector('.tab-navigation');
    
    tabViewBtn.addEventListener('click', () => {
        // Switch to tab view
        tabViewBtn.classList.add('active');
        gridViewBtn.classList.remove('active');
        chartsContainer.classList.remove('charts-grid-view');
        chartsContainer.classList.add('charts-tab-view');
        tabNavigation.style.display = 'flex';
        
        // Remove click listeners from panels
        document.querySelectorAll('.chart-panel').forEach(panel => {
            panel.style.cursor = '';
            panel.onclick = null;
        });
        
        // Show only the active tab
        const activeTab = document.querySelector('.tab-btn.active');
        if (activeTab) {
            const tabName = activeTab.dataset.tab;
            document.querySelectorAll('.chart-panel').forEach(panel => {
                panel.classList.remove('active');
            });
            const activePanel = document.getElementById(`${tabName}-container`);
            if (activePanel) {
                activePanel.classList.add('active');
            }
            
            // Resize the active chart after switching to tab view
            setTimeout(() => {
                if (tabName === 'regression') {
                    createRegressionChart();
                } else if (tabName === 'time-series') {
                    createTimeSeriesChart();
                } else if (tabName === 'scatterplot') {
                    createScatterplot();
                } else if (tabName === 'volatility') {
                    createVolatilityChart();
                } else if (tabName === 'swing-states') {
                    createSwingStatesChart();
                }
            }, 50);
        }
    });
    
    gridViewBtn.addEventListener('click', () => {
        // Switch to grid view
        gridViewBtn.classList.add('active');
        tabViewBtn.classList.remove('active');
        chartsContainer.classList.remove('charts-tab-view');
        chartsContainer.classList.add('charts-grid-view');
        tabNavigation.style.display = 'none';
        
        // Show all panels
        document.querySelectorAll('.chart-panel').forEach(panel => {
            panel.classList.add('active');
        });
        
        // Add click listeners to switch to tab view
        setupGridPanelClicks();
        
        // Need to resize charts for grid view
        setTimeout(() => {
            resizeChartsForGridView();
        }, 100);
    });
}

// Setup click handlers for grid panels to expand to tab view
function setupGridPanelClicks() {
    const panels = document.querySelectorAll('.chart-panel');
    const tabViewBtn = document.getElementById('tab-view-btn');
    
    panels.forEach(panel => {
        panel.onclick = () => {
            // Get the panel ID and extract tab name
            const panelId = panel.id;
            const tabName = panelId.replace('-container', '');
            
            // Switch to tab view
            tabViewBtn.click();
            
            // Activate the corresponding tab
            setTimeout(() => {
                const tabBtn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
                if (tabBtn) {
                    tabBtn.click();
                }
                
                // Resize regression chart if switching to it
                if (tabName === 'regression') {
                    createRegressionChart();
                }
            }, 50);
        };
    });
}

// Resize charts when switching to grid view
function resizeChartsForGridView() {
    // Re-render charts to fit in grid
    createTimeSeriesChart();
    createScatterplot();
    createVolatilityChart();
    createSwingStatesChart();
    createRegressionChart();
}

// Regression Analysis Functions
function calculateLinearRegression(data) {
    const n = data.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    
    data.forEach(d => {
        sumX += d.x;
        sumY += d.y;
        sumXY += d.x * d.y;
        sumX2 += d.x * d.x;
    });
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Calculate R-squared
    const yMean = sumY / n;
    let ssTotal = 0, ssResidual = 0;
    
    data.forEach(d => {
        const yPred = slope * d.x + intercept;
        ssTotal += (d.y - yMean) ** 2;
        ssResidual += (d.y - yPred) ** 2;
    });
    
    const rSquared = 1 - (ssResidual / ssTotal);
    
    return { slope, intercept, rSquared };
}

function createRegressionChart() {
    const svg = d3.select("#regression-chart");
    svg.selectAll("*").remove();
    
    const container = document.getElementById('regression-chart');
    const width = container.clientWidth || 960;
    const height = 600;
    const margin = { top: 40, right: 40, bottom: 80, left: 80 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    
    // Get selected demographic
    const demographicSelect = document.getElementById('regression-demographic');
    const selectedDemo = demographicSelect.value;
    
    // Prepare data - filter by zoomed state if applicable
    const regressionData = [];
    Object.keys(electionData).forEach(fips => {
        // If zoomed to a state, only include counties from that state
        if (currentZoomedState && !fips.startsWith(currentZoomedState)) {
            return;
        }
        
        const demo = demographicData[fips];
        const votes = electionData[fips];
        
        if (demo && votes && votes.total > 0) {
            const demoValue = demo[selectedDemo];
            const republicanShare = (votes.republican / votes.total) * 100;
            
            // Only include if demographic value is valid
            if (demoValue !== undefined && demoValue !== null && !isNaN(demoValue)) {
                regressionData.push({
                    x: demoValue,
                    y: republicanShare,
                    fips: fips,
                    county: demo.county_name,
                    state: demo.state,
                    total: votes.total
                });
            }
        }
    });
    
    if (regressionData.length === 0) {
        svg.append("text")
            .attr("x", width / 2)
            .attr("y", height / 2)
            .attr("text-anchor", "middle")
            .style("font-size", "16px")
            .style("fill", "#999")
            .text("No data available for regression");
        return;
    }
    
    // Calculate regression
    const regression = calculateLinearRegression(regressionData);
    
    // Create scales
    const xExtent = d3.extent(regressionData, d => d.x);
    const xScale = d3.scaleLinear()
        .domain(xExtent)
        .range([0, plotWidth])
        .nice();
    
    const yScale = d3.scaleLinear()
        .domain([0, 100])
        .range([plotHeight, 0]);
    
    const sizeScale = d3.scaleSqrt()
        .domain(d3.extent(regressionData, d => d.total))
        .range([2, 15]);
    
    // Create main group
    const g = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Add axes
    const xAxis = d3.axisBottom(xScale);
    const yAxis = d3.axisLeft(yScale);
    
    g.append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${plotHeight})`)
        .call(xAxis);
    
    g.append("g")
        .attr("class", "axis")
        .call(yAxis);
    
    // Add axis labels
    const demographicLabels = {
        'white': 'White Population %',
        'black': 'Black Population %',
        'hispanic': 'Hispanic Population %',
        'asian': 'Asian Population %',
        'native': 'Native American Population %',
        'bachelors': "Bachelor's Degree or Higher %",
        'median_household_income': 'Median Household Income ($)'
    };
    
    // Add title with year
    g.append("text")
        .attr("x", plotWidth / 2)
        .attr("y", -25)
        .attr("text-anchor", "middle")
        .attr("class", "regression-year-title")
        .style("font-size", "14px")
        .style("font-weight", "600")
        .text(`Demographic Regression Analysis (${currentYear})`);
    
    // Add scope indicator if zoomed to a state
    if (currentZoomedState) {
        const stateAbbr = getStateAbbrFromFips(currentZoomedState);
        g.append("text")
            .attr("x", plotWidth / 2)
            .attr("y", -8)
            .attr("text-anchor", "middle")
            .attr("class", "regression-scope-label")
            .style("font-size", "12px")
            .style("font-weight", "600")
            .style("fill", "#CC0000")
            .text(`Showing: ${stateAbbr} counties only`);
    }
    
    g.append("text")
        .attr("x", plotWidth / 2)
        .attr("y", plotHeight + 50)
        .attr("text-anchor", "middle")
        .attr("class", "axis-label")
        .style("font-size", "14px")
        .style("font-weight", "600")
        .text(demographicLabels[selectedDemo]);
    
    g.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -plotHeight / 2)
        .attr("y", -55)
        .attr("text-anchor", "middle")
        .attr("class", "axis-label")
        .style("font-size", "14px")
        .style("font-weight", "600")
        .text("Republican Vote Share (%)");
    
    // Draw regression line
    const lineData = [
        { x: xExtent[0], y: regression.slope * xExtent[0] + regression.intercept },
        { x: xExtent[1], y: regression.slope * xExtent[1] + regression.intercept }
    ];
    
    g.append("line")
        .attr("class", "regression-line")
        .attr("x1", xScale(lineData[0].x))
        .attr("y1", yScale(lineData[0].y))
        .attr("x2", xScale(lineData[1].x))
        .attr("y2", yScale(lineData[1].y));
    
    // Draw scatter points
    g.selectAll(".regression-dot")
        .data(regressionData)
        .join("circle")
        .attr("class", "regression-dot")
        .attr("cx", d => xScale(d.x))
        .attr("cy", d => yScale(d.y))
        .attr("r", d => sizeScale(d.total))
        .attr("fill", d => d.y > 50 ? "#d62728" : "#1f77b4")
        .on("mouseover", function(event, d) {
            d3.select(this).attr("opacity", 1).attr("stroke-width", 2);
            
            d3.select("#county-info").html(`
                <strong>County:</strong> ${d.county}, ${d.state}<br>
                <strong>${demographicLabels[selectedDemo]}:</strong> ${
                    selectedDemo === 'median_household_income' 
                        ? '$' + d.x.toLocaleString() 
                        : d.x.toFixed(1) + '%'
                }<br>
                <strong>Republican Share:</strong> ${d.y.toFixed(1)}%<br>
                <strong>Democratic Share:</strong> ${(100 - d.y).toFixed(1)}%<br>
                <strong>Total Votes:</strong> ${d.total.toLocaleString()}<br>
                <strong>Predicted Republican Share:</strong> ${(regression.slope * d.x + regression.intercept).toFixed(1)}%
            `);
        })
        .on("mouseout", function() {
            d3.select(this).attr("opacity", 0.6).attr("stroke-width", 1);
        });
    
    // Update regression statistics
    updateRegressionStats(regression, selectedDemo, regressionData.length);
    
    // Set up demographic selector listener
    demographicSelect.onchange = () => {
        createRegressionChart();
    };
}

function updateRegressionStats(regression, demographic, n) {
    const demographicLabels = {
        'white': 'White Population %',
        'black': 'Black Population %',
        'hispanic': 'Hispanic Population %',
        'asian': 'Asian Population %',
        'native': 'Native American Population %',
        'bachelors': "Bachelor's Degree or Higher %",
        'median_household_income': 'Median Household Income'
    };
    
    const statsDiv = document.getElementById('regression-stats');
    const direction = regression.slope > 0 ? 'increases' : 'decreases';
    const absSlope = Math.abs(regression.slope);
    
    let interpretation = '';
    if (demographic === 'median_household_income') {
        interpretation = `For every $1,000 increase in ${demographicLabels[demographic].toLowerCase()}, 
            Republican vote share ${direction} by ${(absSlope * 1000).toFixed(2)} percentage points.`;
    } else {
        interpretation = `For every 1% increase in ${demographicLabels[demographic].toLowerCase()}, 
            Republican vote share ${direction} by ${absSlope.toFixed(2)} percentage points.`;
    }
    
    const scopeText = currentZoomedState 
        ? ` (${getStateAbbrFromFips(currentZoomedState)} only)` 
        : ' (All US counties)';
    
    statsDiv.innerHTML = `
        <h3>Regression Statistics${scopeText}</h3>
        <p><strong>Model:</strong> Republican Share = ${regression.intercept.toFixed(2)} + ${regression.slope.toFixed(4)} × ${demographicLabels[demographic]}</p>
        <p><strong>R² (Coefficient of Determination):</strong> ${regression.rSquared.toFixed(4)} 
            (${(regression.rSquared * 100).toFixed(2)}% of variance explained)</p>
        <p><strong>Sample Size:</strong> ${n.toLocaleString()} counties</p>
        <p><strong>Interpretation:</strong> ${interpretation}</p>
    `;
}
