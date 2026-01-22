# Urban Observer

Live data visualization for Newcastle Urban Observatory sensors.

![Urban Observer](https://img.shields.io/badge/node-%3E%3D16-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue)

## Features

- **8 sensor categories**: Air Quality, Traffic, Pedestrian, Weather, Noise, Energy, Water Quality, Parking
- **3 visualization modes**: Radial, Grid, Stream
- **Real-time updates** every 5 seconds
- **Interactive**: Hover for tooltips, click for details, toggle categories on/off

## Quick Start

```bash
# Install dependencies
npm install

# Start the server
npm start

# Open in browser
http://localhost:3030
```

## Controls

| Action | Control |
|--------|---------|
| Switch to Radial view | Click button or press `1` |
| Switch to Grid view | Click button or press `2` |
| Switch to Stream view | Click button or press `3` |
| Toggle category | Click category in sidebar |
| View sensor details | Hover or click on sensor |

## Data Source

Data from [Newcastle Urban Observatory](https://newcastle.urbanobservatory.ac.uk) - the UK's largest set of publicly available real-time urban data.

Currently running with simulated data. To use live data (when API is available), edit `server.js` line 8:

```javascript
const USE_MOCK_DATA = false;
```

## Tech Stack

- **Frontend**: p5.js, vanilla JavaScript
- **Backend**: Node.js, Express
- **Data**: Newcastle Urban Observatory API

## License

MIT
