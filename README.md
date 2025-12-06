# Polls Polls Polls - US Presidential Election Data Visualization

## Project Overview

This interactive visualization tool explores US presidential election data from 2000-2024, providing insights into voting patterns, demographic trends, and electoral volatility across states and counties. The project combines multiple coordinated views including choropleth maps, time series charts, scatterplots, and statistical analyses to enable comprehensive exploration of electoral behavior over time.

## Project Links

- **Project Website**: [https://dataviscourse2025.github.io/final-project-polls-polls-polls/](https://dataviscourse2025.github.io/final-project-polls-polls-polls/)
- **Screencast Video**: [https://drive.google.com/file/d/1sRwPYP2_gjdi59s3i9Lopn8Zo2urxJGa/preview](https://drive.google.com/file/d/1sRwPYP2_gjdi59s3i9Lopn8Zo2urxJGa/preview)
- **Repository**: [https://github.com/dataviscourse2025/final-project-polls-polls-polls](https://github.com/dataviscourse2025/final-project-polls-polls-polls)

## Code Attribution

### Our Code
All custom implementation code is contained in the following files:
- `script.js` - Main visualization logic, data processing, and interactive features
- `styles.css` - Complete styling including dark mode support
- `dark-mode.js` - Dark mode toggle functionality shared across pages
- `index.html` - Main visualization page structure
- `how-to-use.html` - User guide and documentation
- `video-demo.html` - Video demonstration page
- `works_cited.html` - Data sources and references

### External Libraries
- **D3.js v7** (https://d3js.org/) - Data visualization and DOM manipulation
- **TopoJSON v3** (https://github.com/topojson/topojson) - Geographic data encoding and decoding

## Data Sources
- **MIT Election Data and Science Lab** - County-level presidential election returns (2000-2024)
  - File: `data/countypres_2000-2024.csv`
  - Source: https://electionlab.mit.edu/
- **OpenIntro County Complete Dataset** - County-level demographic and geographic data
  - File: `data/county_complete.csv`
  - Includes: Population demographics (race/ethnicity), education levels, median household income
  - Source: https://openintro.org/data/?data=county_complete
- **TopoJSON US Atlas** - US counties and states geographic boundaries
  - Source: https://cdn.jsdelivr.net/npm/us-atlas@3/counties-albers-10m.json

## Features

### Main Visualizations
1. **Interactive Choropleth Map** - Color-coded county and state-level election results with zoom functionality
2. **Circle Map View** - Alternative visualization showing county results as proportional circles
3. **Shift Arrows View** - Directional arrows showing electoral shifts between elections
4. **National Popular Vote Over Time** - Track Republican, Democrat, and third-party vote shares over time
5. **Urban vs Rural Voting Patterns** - Scatterplot showing voting behavior by population density (log scale)
6. **State Volatility Chart** - Ranked bar chart of states by electoral swing magnitude
7. **Swing State Trends Over Time** - Line chart tracking Democratic margins in battleground states
8. **Demographic Regression Analysis** - Explore correlations between demographic factors and voting patterns

### Interactive Controls
- **View Select** - Toggle between County View and State View
- **Visualization Type** - Choose between Color Map, Circle Map, and Shift Arrows
- **Year Sliders** (2000-2024) - Two synchronized sliders allow temporal exploration
- **Demographic Filter** - Filter counties by demographic thresholds (White, Black, Hispanic, Asian, Native American population %, Bachelor's degree %, Median household income)
- **Chart View Toggle** - Switch between Tab View (single chart at a time) and Dashboard View (all charts visible)
- **Demographic Variable Selection** - Choose demographic variables for regression analysis
- **Dark Mode** - Theme toggle with persistent preference across sessions
- **State Zoom** - Click states to zoom in for county-level detail
- **Reset Zoom** - Return to full map view after zooming

### Non-Obvious Interface Features

#### Synchronized Year Controls
Two year sliders are provided for convenience - one near the map controls and one near the additional visualizations section. Both sliders are fully synchronized and update all visualizations simultaneously. You can interact with either slider or click on data points in the National Popular Vote Over Time chart to change the active year.

#### Chart Click Interaction
Clicking on individual data points in the National Popular Vote Over Time chart will jump to that specific year, updating all visualizations and both year sliders.

#### View Modes
- **Tab View**: Shows one chart at a time with navigation tabs (default)
- **Dashboard View**: Shows all charts simultaneously in a grid layout

#### Visualization Types
- **Color Map**: Traditional choropleth map with color intensity representing vote margins
- **Circle Map**: Proportional circles sized by vote count, colored by winner
- **Shift Arrows**: Shows directional change between current and previous election

#### Demographic Filtering
Select a demographic variable (race/ethnicity, education, income) and set a minimum threshold to filter which counties are displayed on the map. This helps identify how specific demographic groups vote.

#### Demographic Regression
The regression chart analyzes the relationship between demographic variables and Republican vote share. When zoomed to a state, only that state's counties are shown in the regression analysis.

#### Alaska Special Handling
Alaska's data uses FIPS codes for election districts rather than census areas. The visualization handles this by mapping all Alaska FIPS codes (02xxx) to state-level data. Tooltips for Alaska counties include a note explaining this limitation.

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

- Aiden de Boer
- Josh Greenbaum
- Sohil Narra

Created for DS 4630 - Visualization for Data Science, Fall 2025

## License

This project is submitted as coursework. Data sources have their own licenses as cited in works_cited.html.
