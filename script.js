// Main JavaScript file for Polls Polls Polls

// Global variables
let allElectionData = {}; // Store data for all years
let electionData = {}; // Current year's county data
let stateData = {}; // Current year's state data
let previousElectionData = {}; // Previous year's county data
let previousStateData = {}; // Previous year's state data
let currentView = 'county';
let currentYear = 2024;
let currentVizType = 'choropleth'; // 'choropleth', 'circles', or 'shift'
let usTopoJSON = null;

document.addEventListener('DOMContentLoaded', function() {
    console.log('Page loaded successfully!');
    
    // Initialize your application here
    init();
});

async function init() {
    console.log('Application initialized');
    
    // Load election data first, then create the map
    await loadElectionData();
    await createUSMap();
    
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
    
    yearSlider.addEventListener('input', (e) => {
        currentYear = parseInt(e.target.value);
        yearDisplay.textContent = currentYear;
        processYearData(currentYear);
        updateMapView();
    });
    
    // Make tick marks clickable
    document.querySelectorAll('.tick').forEach(tick => {
        tick.addEventListener('click', (e) => {
            const year = parseInt(e.target.dataset.year);
            yearSlider.value = year;
            currentYear = year;
            yearDisplay.textContent = currentYear;
            processYearData(currentYear);
            updateMapView();
        });
    });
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
        
        // Process initial year (2024)
        processYearData(currentYear);
        
    } catch (error) {
        console.error('Error loading election data:', error);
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
    // Set up SVG dimensions
    const width = 960;
    const height = 600;
    
    const svg = d3.select("#us-map")
        .attr("viewBox", [0, 0, width, height])
        .attr("width", "100%")
        .attr("height", "100%");
    
    // Clear any existing content
    svg.selectAll("*").remove();
    
    try {
        // Load US county data from public source
        // This uses the US Atlas TopoJSON file which includes counties with FIPS codes
        usTopoJSON = await d3.json('https://cdn.jsdelivr.net/npm/us-atlas@3/counties-albers-10m.json');
        
        console.log('US data loaded successfully');
        console.log('Data structure:', usTopoJSON);
        
        // The data is already in Albers USA projection, so we don't need to project it
        const path = d3.geoPath();
        
        // Convert TopoJSON to GeoJSON features
        const counties = topojson.feature(usTopoJSON, usTopoJSON.objects.counties);
        const states = topojson.feature(usTopoJSON, usTopoJSON.objects.states);
        
        console.log('Counties features:', counties.features.length);
        
        // Draw counties
        svg.append("g")
            .attr("class", "counties")
            .selectAll("path")
            .data(counties.features)
            .join("path")
            .attr("class", "county")
            .attr("d", path)
            .attr("data-fips", d => d.id) // FIPS code is stored in the id field
            .attr("fill", d => getCountyColor(d.id))
            .attr("stroke", "#fff")
            .attr("stroke-width", 0.5)
            .on("mouseover", function(event, d) {
                const fips = d.id;
                const countyName = d.properties.name || "Unknown County";
                const data = electionData[fips];
                
                // Update info panel
                let infoHTML = `<strong>Year:</strong> ${currentYear}<br><strong>County:</strong> ${countyName}<br><strong>FIPS Code:</strong> ${fips}`;
                
                if (data) {
                    const winner = data.republican > data.democrat ? 'Republican' : 'Democrat';
                    const repPct = ((data.republican / data.total) * 100).toFixed(1);
                    const demPct = ((data.democrat / data.total) * 100).toFixed(1);
                    
                    infoHTML += `<br><strong>Winner:</strong> ${winner}`;
                    infoHTML += `<br><strong>Republican:</strong> ${data.republican.toLocaleString()} (${repPct}%)`;
                    infoHTML += `<br><strong>Democrat:</strong> ${data.democrat.toLocaleString()} (${demPct}%)`;
                } else {
                    infoHTML += `<br><em>No data available for ${currentYear}</em>`;
                }
                
                d3.select("#county-info").html(infoHTML);
                
                // Highlight county with border
                d3.select(this)
                    .attr("stroke", "#000")
                    .attr("stroke-width", 2);
            })
            .on("mouseout", function(event, d) {
                // Reset county border
                d3.select(this)
                    .attr("stroke", "#fff")
                    .attr("stroke-width", 0.5);
            })
            .on("click", function(event, d) {
                const fips = d.id;
                const countyName = d.properties.name || "Unknown County";
                const data = electionData[fips];
                console.log(`Clicked county: ${countyName}, FIPS: ${fips}`, data);
            });
        
        // Draw state boundaries on top
        svg.append("path")
            .datum(topojson.mesh(usTopoJSON, usTopoJSON.objects.states, (a, b) => a !== b))
            .attr("class", "state-boundary")
            .attr("d", path);
        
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
    const path = d3.geoPath();
    
    // Clear existing map
    svg.selectAll("*").remove();
    
    if (currentVizType === 'choropleth') {
        // Draw choropleth (color) map
        drawChoroplethMap(svg, path);
    } else if (currentVizType === 'circles') {
        // Draw circle (proportional symbol) map
        drawCircleMap(svg, path);
    } else if (currentVizType === 'shift') {
        // Draw shift arrows map
        drawShiftMap(svg, path);
    }
    
    console.log(`Map view updated to: ${currentView}, viz type: ${currentVizType}`);
}

function drawChoroplethMap(svg, path) {
    if (currentView === 'county') {
        // Draw county view
        const counties = topojson.feature(usTopoJSON, usTopoJSON.objects.counties);
        
        svg.append("g")
            .attr("class", "counties")
            .selectAll("path")
            .data(counties.features)
            .join("path")
            .attr("class", "county")
            .attr("d", path)
            .attr("data-fips", d => d.id)
            .attr("fill", d => getCountyColor(d.id))
            .attr("stroke", "#fff")
            .attr("stroke-width", 0.5)
            .on("mouseover", function(event, d) {
                const fips = d.id;
                const countyName = d.properties.name || "Unknown County";
                const data = electionData[fips];
                
                let infoHTML = `<strong>County:</strong> ${countyName}<br><strong>FIPS Code:</strong> ${fips}`;
                
                if (data) {
                    const winner = data.republican > data.democrat ? 'Republican' : 'Democrat';
                    const repPct = ((data.republican / data.total) * 100).toFixed(1);
                    const demPct = ((data.democrat / data.total) * 100).toFixed(1);
                    
                    infoHTML += `<br><strong>Winner:</strong> ${winner}`;
                    infoHTML += `<br><strong>Republican:</strong> ${data.republican.toLocaleString()} (${repPct}%)`;
                    infoHTML += `<br><strong>Democrat:</strong> ${data.democrat.toLocaleString()} (${demPct}%)`;
                } else {
                    infoHTML += `<br><em>No data available</em>`;
                }
                
                d3.select("#county-info").html(infoHTML);
                d3.select(this).attr("stroke", "#000").attr("stroke-width", 2);
            })
            .on("mouseout", function() {
                d3.select(this).attr("stroke", "#fff").attr("stroke-width", 0.5);
            })
            .on("click", function(event, d) {
                const fips = d.id;
                const data = electionData[fips];
                console.log(`Clicked county FIPS: ${fips}`, data);
            });
        
        // Draw state boundaries
        svg.append("path")
            .datum(topojson.mesh(usTopoJSON, usTopoJSON.objects.states, (a, b) => a !== b))
            .attr("class", "state-boundary")
            .attr("d", path);
            
    } else {
        // Draw state view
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
                const stateAbbr = stateFipsToAbbr[d.id];
                const data = stateData[stateAbbr];
                console.log(`Clicked state: ${stateAbbr}`, data);
            });
    }
}

function drawCircleMap(svg, path) {
    // Draw base map in light gray
    if (currentView === 'county') {
        const counties = topojson.feature(usTopoJSON, usTopoJSON.objects.counties);
        
        svg.append("g")
            .attr("class", "counties-base")
            .selectAll("path")
            .data(counties.features)
            .join("path")
            .attr("d", path)
            .attr("fill", "#f0f0f0")
            .attr("stroke", "#ddd")
            .attr("stroke-width", 0.3);
        
        // Draw circles for counties
        const radiusScale = d3.scaleSqrt()
            .domain([0, d3.max(Object.values(electionData), d => d.total)])
            .range([0, 30]);
        
        const circleData = counties.features
            .map(feature => {
                const fips = feature.id;
                const data = electionData[fips];
                const centroid = path.centroid(feature);
                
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
                
                d3.select("#county-info").html(infoHTML);
                d3.select(this).attr("stroke-width", 2.5).attr("opacity", 1);
            })
            .on("mouseout", function() {
                d3.select(this).attr("stroke-width", 1).attr("opacity", 0.8);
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
    
    // Always draw state boundaries on top for reference
    svg.append("path")
        .datum(topojson.mesh(usTopoJSON, usTopoJSON.objects.states, (a, b) => a !== b))
        .attr("class", "state-boundary")
        .attr("d", path)
        .attr("fill", "none")
        .attr("stroke", "#666")
        .attr("stroke-width", 1.5);
}

function drawShiftMap(svg, path) {
    const hasPreviousData = Object.keys(previousElectionData).length > 0 || Object.keys(previousStateData).length > 0;
    
    if (currentView === 'county') {
        const counties = topojson.feature(usTopoJSON, usTopoJSON.objects.counties);
        
        // Draw base map
        svg.append("g")
            .attr("class", "counties-base")
            .selectAll("path")
            .data(counties.features)
            .join("path")
            .attr("class", "region-base-shift")
            .attr("d", path);
        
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
        const arrowData = counties.features
            .map(feature => {
                const fips = feature.id;
                const currentData = electionData[fips];
                const previousData = previousElectionData[fips];
                const centroid = path.centroid(feature);
                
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
        });
}

// Helper function to get county data by FIPS code
function getCountyByFIPS(fips) {
    const county = d3.select(`[data-fips="${fips}"]`);
    return county.empty() ? null : county.datum();
}
