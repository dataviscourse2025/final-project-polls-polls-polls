// Main JavaScript file for Polls Polls Polls

document.addEventListener('DOMContentLoaded', function() {
    console.log('Page loaded successfully!');
    
    // Initialize your application here
    init();
});

function init() {
    console.log('Application initialized');
    createUSMap();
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
        const us = await d3.json('https://cdn.jsdelivr.net/npm/us-atlas@3/counties-albers-10m.json');
        
        console.log('US data loaded successfully');
        console.log('Data structure:', us);
        
        // The data is already in Albers USA projection, so we don't need to project it
        const path = d3.geoPath();
        
        // Convert TopoJSON to GeoJSON features
        const counties = topojson.feature(us, us.objects.counties);
        const states = topojson.feature(us, us.objects.states);
        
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
            .on("mouseover", function(event, d) {
                const fips = d.id;
                const countyName = d.properties.name || "Unknown County";
                
                // Update info panel
                d3.select("#county-info")
                    .html(`County: ${countyName}<br>FIPS Code: ${fips}`);
                
                // Highlight county
                d3.select(this)
                    .style("fill", "#007bff");
            })
            .on("mouseout", function(event, d) {
                // Reset county color
                d3.select(this)
                    .style("fill", null);
            })
            .on("click", function(event, d) {
                const fips = d.id;
                const countyName = d.properties.name || "Unknown County";
                console.log(`Clicked county: ${countyName}, FIPS: ${fips}`);
            });
        
        // Draw state boundaries on top
        svg.append("path")
            .datum(topojson.mesh(us, us.objects.states, (a, b) => a !== b))
            .attr("class", "state-boundary")
            .attr("d", path);
        
        console.log('Map rendered successfully');
        
    } catch (error) {
        console.error('Error loading or rendering map:', error);
        d3.select("#county-info")
            .html(`<span style="color: red;">Error loading map data: ${error.message}</span>`);
    }
}

// Helper function to get county data by FIPS code
function getCountyByFIPS(fips) {
    const county = d3.select(`[data-fips="${fips}"]`);
    return county.empty() ? null : county.datum();
}
