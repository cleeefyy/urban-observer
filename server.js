const express = require('express');
const app = express();
const PORT = 3030;

// ============================================
// CONFIGURATION
// ============================================
const USE_MOCK_DATA = true;
const API_BASE = 'https://newcastle.urbanobservatory.ac.uk/api/v1.1';

// All sensor categories from Urban Observatory
const CATEGORIES = {
    'air-quality': {
        name: 'Air Quality',
        icon: 'wind',
        color: '#4ECDC4',
        sensors: [
            { id: 'AQ_NO2_NEWCASTLE_CENTRE', name: 'NO2 Centre', unit: 'µg/m³', min: 0, max: 100 },
            { id: 'AQ_PM25_NEWCASTLE_CENTRE', name: 'PM2.5 Centre', unit: 'µg/m³', min: 0, max: 50 },
            { id: 'AQ_PM10_NEWCASTLE_CENTRE', name: 'PM10 Centre', unit: 'µg/m³', min: 0, max: 80 },
            { id: 'AQ_O3_NEWCASTLE_CENTRE', name: 'Ozone', unit: 'µg/m³', min: 0, max: 120 }
        ]
    },
    'traffic': {
        name: 'Traffic Flow',
        icon: 'car',
        color: '#FF6B6B',
        sensors: [
            { id: 'TRAF_FLOW_A167_NORTH', name: 'A167 North', unit: 'vehicles/hr', min: 0, max: 2000 },
            { id: 'TRAF_FLOW_A167_SOUTH', name: 'A167 South', unit: 'vehicles/hr', min: 0, max: 2000 },
            { id: 'TRAF_FLOW_CENTRAL_MOTORWAY', name: 'Central Motorway', unit: 'vehicles/hr', min: 0, max: 3000 },
            { id: 'TRAF_FLOW_COAST_ROAD', name: 'Coast Road', unit: 'vehicles/hr', min: 0, max: 2500 }
        ]
    },
    'pedestrian': {
        name: 'Pedestrian',
        icon: 'walk',
        color: '#95E1D3',
        sensors: [
            { id: 'PER_PEOPLE_BARRAS_BRIDGE_NS', name: 'Barras Bridge N→S', unit: 'people/5min', min: 0, max: 200 },
            { id: 'PER_PEOPLE_BARRAS_BRIDGE_SN', name: 'Barras Bridge S→N', unit: 'people/5min', min: 0, max: 200 },
            { id: 'PER_PEOPLE_NORTHUMBERLAND_ST', name: 'Northumberland St', unit: 'people/5min', min: 0, max: 400 },
            { id: 'PER_PEOPLE_GREY_ST', name: 'Grey Street', unit: 'people/5min', min: 0, max: 300 }
        ]
    },
    'weather': {
        name: 'Weather',
        icon: 'cloud',
        color: '#74B9FF',
        sensors: [
            { id: 'MET_TEMP_NEWCASTLE', name: 'Temperature', unit: '°C', min: -10, max: 35 },
            { id: 'MET_HUMIDITY_NEWCASTLE', name: 'Humidity', unit: '%', min: 0, max: 100 },
            { id: 'MET_WIND_SPEED_NEWCASTLE', name: 'Wind Speed', unit: 'm/s', min: 0, max: 30 },
            { id: 'MET_PRESSURE_NEWCASTLE', name: 'Pressure', unit: 'hPa', min: 980, max: 1040 },
            { id: 'MET_RAINFALL_NEWCASTLE', name: 'Rainfall', unit: 'mm/hr', min: 0, max: 20 }
        ]
    },
    'noise': {
        name: 'Noise Levels',
        icon: 'volume',
        color: '#DDA0DD',
        sensors: [
            { id: 'NOISE_LEQT_CITY_CENTRE', name: 'City Centre', unit: 'dB', min: 30, max: 90 },
            { id: 'NOISE_LEQT_QUAYSIDE', name: 'Quayside', unit: 'dB', min: 30, max: 85 },
            { id: 'NOISE_LEQT_JESMOND', name: 'Jesmond', unit: 'dB', min: 25, max: 70 }
        ]
    },
    'energy': {
        name: 'Energy',
        icon: 'bolt',
        color: '#FFEAA7',
        sensors: [
            { id: 'ENERGY_USB_TOTAL', name: 'USB Building Total', unit: 'kW', min: 0, max: 500 },
            { id: 'ENERGY_USB_HVAC', name: 'USB HVAC', unit: 'kW', min: 0, max: 200 },
            { id: 'ENERGY_USB_LIGHTING', name: 'USB Lighting', unit: 'kW', min: 0, max: 100 }
        ]
    },
    'water': {
        name: 'Water Quality',
        icon: 'droplet',
        color: '#81ECEC',
        sensors: [
            { id: 'WATER_TEMP_TYNE', name: 'Tyne Temperature', unit: '°C', min: 0, max: 25 },
            { id: 'WATER_PH_TYNE', name: 'Tyne pH', unit: 'pH', min: 6, max: 9 },
            { id: 'WATER_DO_TYNE', name: 'Dissolved Oxygen', unit: 'mg/L', min: 0, max: 15 }
        ]
    },
    'parking': {
        name: 'Parking',
        icon: 'parking',
        color: '#A29BFE',
        sensors: [
            { id: 'PARK_ELDON_SQUARE', name: 'Eldon Square', unit: '% full', min: 0, max: 100 },
            { id: 'PARK_ELDON_GARDEN', name: 'Eldon Garden', unit: '% full', min: 0, max: 100 },
            { id: 'PARK_GRAINGER_TOWN', name: 'Grainger Town', unit: '% full', min: 0, max: 100 }
        ]
    }
};

// Serve static files
app.use(express.static('.'));

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        mockMode: USE_MOCK_DATA,
        timestamp: new Date().toISOString(),
        categories: Object.keys(CATEGORIES).length
    });
});

// Get all categories
app.get('/categories', (req, res) => {
    const summary = {};
    for (const [key, cat] of Object.entries(CATEGORIES)) {
        summary[key] = {
            name: cat.name,
            icon: cat.icon,
            color: cat.color,
            sensorCount: cat.sensors.length
        };
    }
    res.json(summary);
});

// Get sensors for a category
app.get('/category/:key', (req, res) => {
    const category = CATEGORIES[req.params.key];
    if (!category) {
        return res.status(404).json({ error: 'Category not found' });
    }
    res.json(category);
});

// Get all data
app.get('/data', async (req, res) => {
    const result = {};

    for (const [catKey, category] of Object.entries(CATEGORIES)) {
        result[catKey] = {
            name: category.name,
            color: category.color,
            icon: category.icon,
            sensors: []
        };

        for (const sensor of category.sensors) {
            if (USE_MOCK_DATA) {
                result[catKey].sensors.push(generateMockSensorData(sensor, catKey));
            } else {
                try {
                    const data = await fetchRealData(sensor.id);
                    result[catKey].sensors.push({ ...sensor, ...data });
                } catch (e) {
                    result[catKey].sensors.push(generateMockSensorData(sensor, catKey));
                }
            }
        }
    }

    res.json(result);
});

// Generate realistic mock data
function generateMockSensorData(sensor, category) {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();

    let value;
    const range = sensor.max - sensor.min;

    switch (category) {
        case 'air-quality':
            // Higher during rush hours
            const aqBase = 0.3 + Math.sin((hour - 8) / 24 * Math.PI * 2) * 0.2;
            value = sensor.min + range * (aqBase + Math.random() * 0.2);
            break;

        case 'traffic':
            // Peak at 8am and 5pm
            const morning = Math.exp(-Math.pow(hour - 8, 2) / 8);
            const evening = Math.exp(-Math.pow(hour - 17, 2) / 8);
            const trafficBase = 0.2 + (morning + evening) * 0.4;
            value = sensor.min + range * (trafficBase + Math.random() * 0.15);
            break;

        case 'pedestrian':
            // Shopping hours pattern
            const pedBase = hour >= 9 && hour <= 18 ? 0.5 + Math.random() * 0.3 : 0.1 + Math.random() * 0.15;
            value = sensor.min + range * pedBase;
            break;

        case 'weather':
            if (sensor.id.includes('TEMP')) {
                // Temperature varies by time of day
                value = 8 + Math.sin((hour - 6) / 24 * Math.PI * 2) * 6 + Math.random() * 2;
            } else if (sensor.id.includes('HUMIDITY')) {
                value = 60 + Math.random() * 25;
            } else if (sensor.id.includes('WIND')) {
                value = 3 + Math.random() * 8;
            } else if (sensor.id.includes('PRESSURE')) {
                value = 1010 + Math.random() * 20 - 10;
            } else if (sensor.id.includes('RAINFALL')) {
                value = Math.random() < 0.7 ? 0 : Math.random() * 5;
            } else {
                value = sensor.min + Math.random() * range;
            }
            break;

        case 'noise':
            // Louder during day
            const noiseBase = hour >= 7 && hour <= 22 ? 0.5 : 0.2;
            value = sensor.min + range * (noiseBase + Math.random() * 0.3);
            break;

        case 'energy':
            // Higher during work hours
            const workHours = hour >= 8 && hour <= 18;
            const energyBase = workHours ? 0.6 : 0.2;
            value = sensor.min + range * (energyBase + Math.random() * 0.2);
            break;

        case 'water':
            if (sensor.id.includes('TEMP')) {
                value = 10 + Math.random() * 5;
            } else if (sensor.id.includes('PH')) {
                value = 7 + Math.random() * 1 - 0.5;
            } else {
                value = sensor.min + Math.random() * range * 0.6;
            }
            break;

        case 'parking':
            // Fuller during work/shopping hours
            const parkBase = hour >= 9 && hour <= 18 ? 0.6 : 0.2;
            value = sensor.min + range * (parkBase + Math.random() * 0.3);
            break;

        default:
            value = sensor.min + Math.random() * range;
    }

    // Round appropriately
    if (sensor.unit === 'pH') {
        value = Math.round(value * 10) / 10;
    } else if (sensor.unit === '°C' || sensor.unit === 'm/s') {
        value = Math.round(value * 10) / 10;
    } else {
        value = Math.round(value);
    }

    return {
        id: sensor.id,
        name: sensor.name,
        value: value,
        unit: sensor.unit,
        min: sensor.min,
        max: sensor.max,
        timestamp: now.toISOString(),
        source: 'mock',
        percent: Math.round(((value - sensor.min) / (sensor.max - sensor.min)) * 100)
    };
}

// Fetch real data from API
async function fetchRealData(sensorId) {
    const url = `${API_BASE}/sensors/${sensorId}/data/json/?last_n_days=1`;
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const sensors = data.sensors || [];

    if (sensors.length === 0 || !sensors[0].data || sensors[0].data.length === 0) {
        throw new Error('No data');
    }

    const latest = sensors[0].data[sensors[0].data.length - 1];

    return {
        value: parseFloat(latest.Value) || 0,
        timestamp: latest.Timestamp || new Date().toISOString(),
        source: 'live'
    };
}

app.listen(PORT, () => {
    console.log(`
    ╭─────────────────────────────────────────╮
    │         URBAN OBSERVER                  │
    │         Newcastle Live Data             │
    ├─────────────────────────────────────────┤
    │  Server:    http://localhost:${PORT}       │
    │  Mode:      ${USE_MOCK_DATA ? 'MOCK DATA' : 'LIVE API'}                 │
    │  Categories: ${Object.keys(CATEGORIES).length}                          │
    ╰─────────────────────────────────────────╯
    `);
});
