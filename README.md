# Polls Polls Polls - US Presidential Election Data Visualization

## Project Overview

This interactive visualization tool explores US presidential election data from 2000-2024, providing insights into voting patterns, demographic trends, and electoral volatility across states and counties. The project combines multiple coordinated views including choropleth maps, time series charts, scatterplots, and statistical analyses to enable comprehensive exploration of electoral behavior over time.

## Project Links

- **Project Website**: [GitHub Pages URL - To be added]
- **Screencast Video**: [https://drive.google.com/file/d/1sRwPYP2_gjdi59s3i9Lopn8Zo2urxJGa/preview]
- **Repository**: [https://github.com/dataviscourse2025/final-project-polls-polls-polls]

## Code Attribution

### Our Code
All custom implementation code is contained in the following files:
- `script.js` (3,276 lines) - Main visualization logic, data processing, and interactive features
- `styles.css` (1,400+ lines) - Complete styling including dark mode support
- `dark-mode.js` - Dark mode toggle functionality shared across pages
- `index.html` - Main visualization page structure
- `how-to-use.html` - User guide and documentation
- `video-demo.html` - Video demonstration page
- `works_cited.html` - Data sources and references

### External Libraries
- **D3.js v7** (https://d3js.org/) - Data visualization and DOM manipulation
- **TopoJSON v3** (https://github.com/topojson/topojson) - Geographic data encoding and decoding

### Data Sources
- **MIT Election Data and Science Lab** - County-level presidential election returns (2000-2024)
  - File: `data/countypres_2000-2024.csv`
  - Source: https://electionlab.mit.edu/data
- **TopoJSON US Atlas** - US counties and states geographic boundaries
  - Source: https://cdn.jsdelivr.net/npm/us-atlas@3/counties-albers-10m.json

## Features

### Main Visualizations
1. **Interactive Choropleth Map** - Color-coded county and state-level election results with zoom functionality
2. **Circle Map View** - Alternative visualization showing county results as proportional circles
3. **National Popular Vote Timeline** - Track Republican, Democrat, and third-party vote shares over time
4. **Demographic Regression Analysis** - Explore correlations between demographic factors and voting patterns
5. **Urban vs Rural Analysis** - Scatterplot showing voting behavior by population density
6. **State Volatility Chart** - Ranked bar chart of states by electoral swing magnitude

### Interactive Controls
- **Year Slider** (2000-2024) - Two synchronized sliders allow temporal exploration
- **Play/Pause Animation** - Automatically advance through years with 2.5-second intervals
- **View Switching** - Toggle between Dashboard and Tab layouts
- **Map Mode Toggle** - Switch between choropleth colors and circle representations
- **Demographic Filters** - Analyze by median income, education level, age, and more
- **Dark Mode** - Theme toggle with persistent preference across sessions
- **State Zoom** - Click states to zoom in for county-level detail

### Non-Obvious Interface Features

#### Synchronized Year Controls
Two year sliders are provided for convenience - one at the top of the page and one near the additional visualizations section. Both sliders are fully synchronized and update all visualizations simultaneously. You can interact with either slider or click on any chart data point to change the active year.

#### Chart Click Interaction
Clicking on individual data points in the National Popular Vote Over Time chart will jump to that specific year, updating all visualizations and both year sliders.

#### Smooth Color Transitions
When changing years using the slider or play button, county and state colors transition smoothly over 1 second to help visualize changes in voting patterns.

#### Alaska Special Handling
Alaska's data uses FIPS codes for election districts rather than census areas. The visualization handles this by mapping all Alaska FIPS codes (02xxx) to state-level data. Tooltips for Alaska counties include a note explaining this limitation.

#### Regression Chart Auto-Resize
When switching from Dashboard View to Tab View, the demographic regression chart automatically resizes to fit the new layout. This ensures optimal viewing regardless of layout mode.

#### Play Button Auto-Stop
The play animation automatically stops when reaching 2024 (the final year in the dataset). Use the reset button to return to 2000.

#### Persistent Dark Mode
Dark mode preference is saved to browser localStorage and persists across page refreshes and navigation between different pages in the application.

## Technical Implementation

### Data Processing
- County-level election results are aggregated from individual candidate data
- Vote shares are calculated as percentages of total votes cast
- State-level data is computed by aggregating county results
- Demographic correlations use Pearson correlation coefficients
- Volatility is measured as average absolute shift in party margins between elections

### Visualization Architecture
- DOM node storage pattern for maintaining D3 selections across updates
- Coordinated updates across all visualizations when year changes
- Responsive SVG viewBox attributes for scalable graphics
- CSS custom properties for dynamic theming
- Event delegation for efficient interaction handling

### Browser Compatibility
Tested and verified on:
- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

Requires JavaScript enabled and modern browser with ES6+ support.

## File Structure

```
final-project-polls-polls-polls/
├── index.html              # Main visualization page
├── how-to-use.html        # User guide
├── video-demo.html        # Video demonstration
├── works_cited.html       # References and citations
├── script.js              # Main application logic
├── styles.css             # Complete styling
├── dark-mode.js           # Theme toggle functionality
├── README.md              # This file
└── data/
    └── countypres_2000-2024.csv  # Election results data
```

## Running the Project

1. Clone this repository
2. Open `index.html` in a modern web browser
3. No build process or server required - runs entirely client-side

Alternatively, serve the files using any static web server:
```bash
# Python 3
python -m http.server 8000

# Node.js (http-server)
npx http-server
```

Then navigate to `http://localhost:8000`

## Development Notes

- The project uses vanilla JavaScript with D3.js - no framework dependencies
- All data processing occurs client-side for simplicity and portability
- TopoJSON data is fetched from CDN to reduce repository size
- CSV parsing uses D3's built-in data loading capabilities
- Dark mode implementation uses CSS custom properties for maintainability

## Authors

Created for DS 4630 - Visualization for Data Science, Fall 2025

## License

This project is submitted as coursework. Data sources have their own licenses as cited in works_cited.html.
