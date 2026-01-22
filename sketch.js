// ============================================
// URBAN OBSERVER - CLEAN ARTISTIC VISUALIZATION
// ============================================

let sensorData = {};
let categories = {};
let enabledCategories = new Set();
let currentView = 'radial';
let hoveredSensor = null;
let selectedSensor = null;
let dataPoints = 0;
let lastUpdate = null;

// Animation state
let nodes = [];
let targetPositions = {};
let time = 0;

// Config
const POLL_INTERVAL = 5000;
const TRANSITION_SPEED = 0.08;

function setup() {
    const container = document.getElementById('canvas-container');
    const canvas = createCanvas(container.offsetWidth, container.offsetHeight);
    canvas.parent('canvas-container');

    // Smooth rendering
    pixelDensity(2);

    // Initialize
    loadData();
    setupEventListeners();

    // Start polling
    setInterval(loadData, POLL_INTERVAL);
    setInterval(updateClock, 1000);
}

function windowResized() {
    const container = document.getElementById('canvas-container');
    resizeCanvas(container.offsetWidth, container.offsetHeight);
    calculatePositions();
}

// ============================================
// DATA LOADING
// ============================================

async function loadData() {
    try {
        const response = await fetch('/data');
        const data = await response.json();

        // Update sensor values first
        sensorData = data;

        // First load - initialize categories
        if (Object.keys(categories).length === 0) {
            categories = data;
            for (const key of Object.keys(data)) {
                enabledCategories.add(key);
            }
            renderCategoryFilters();
            initializeNodes();
        }

        dataPoints += countSensors();
        lastUpdate = new Date();

        updateStats();
        updateConnectionStatus('connected');

    } catch (e) {
        console.error('Data load error:', e);
        updateConnectionStatus('error');
    }
}

function countSensors() {
    let count = 0;
    for (const cat of Object.values(sensorData)) {
        count += cat.sensors.length;
    }
    return count;
}

// ============================================
// NODE SYSTEM
// ============================================

function initializeNodes() {
    nodes = [];
    let index = 0;

    for (const [catKey, category] of Object.entries(sensorData)) {
        for (const sensor of category.sensors) {
            nodes.push({
                id: sensor.id,
                category: catKey,
                categoryName: category.name,
                color: category.color,
                name: sensor.name,
                x: width / 2,
                y: height / 2,
                targetX: width / 2,
                targetY: height / 2,
                size: 20,
                index: index,
                angle: 0,
                radius: 0
            });
            index++;
        }
    }

    calculatePositions();
}

function calculatePositions() {
    if (nodes.length === 0) return;

    const visibleNodes = nodes.filter(n => enabledCategories.has(n.category));

    switch (currentView) {
        case 'radial':
            calculateRadialPositions(visibleNodes);
            break;
        case 'grid':
            calculateGridPositions(visibleNodes);
            break;
        case 'stream':
            calculateStreamPositions(visibleNodes);
            break;
    }
}

function calculateRadialPositions(visibleNodes) {
    const cx = width / 2;
    const cy = height / 2;
    const maxRadius = min(width, height) * 0.38;

    // Group by category
    const byCategory = {};
    for (const node of visibleNodes) {
        if (!byCategory[node.category]) byCategory[node.category] = [];
        byCategory[node.category].push(node);
    }

    const categoryKeys = Object.keys(byCategory);
    const categoryAngleStep = TWO_PI / categoryKeys.length;

    categoryKeys.forEach((catKey, catIndex) => {
        const catNodes = byCategory[catKey];
        const baseAngle = catIndex * categoryAngleStep - HALF_PI;
        const ringCount = catNodes.length;

        catNodes.forEach((node, i) => {
            const ringRadius = maxRadius * 0.4 + (i / ringCount) * maxRadius * 0.5;
            const angleSpread = 0.4;
            const nodeAngle = baseAngle + (i - ringCount / 2) * angleSpread / ringCount;

            node.targetX = cx + cos(nodeAngle) * ringRadius;
            node.targetY = cy + sin(nodeAngle) * ringRadius;
            node.angle = nodeAngle;
            node.radius = ringRadius;
        });
    });
}

function calculateGridPositions(visibleNodes) {
    const margin = 60;
    const availableWidth = width - margin * 2;
    const availableHeight = height - margin * 2;

    const cols = ceil(sqrt(visibleNodes.length * (availableWidth / availableHeight)));
    const rows = ceil(visibleNodes.length / cols);

    const cellWidth = availableWidth / cols;
    const cellHeight = availableHeight / rows;

    visibleNodes.forEach((node, i) => {
        const col = i % cols;
        const row = floor(i / cols);

        node.targetX = margin + cellWidth * (col + 0.5);
        node.targetY = margin + cellHeight * (row + 0.5);
    });
}

function calculateStreamPositions(visibleNodes) {
    const margin = 80;
    const laneHeight = (height - margin * 2) / (enabledCategories.size || 1);

    // Group by category
    const byCategory = {};
    for (const node of visibleNodes) {
        if (!byCategory[node.category]) byCategory[node.category] = [];
        byCategory[node.category].push(node);
    }

    let laneIndex = 0;
    for (const [catKey, catNodes] of Object.entries(byCategory)) {
        const y = margin + laneHeight * (laneIndex + 0.5);
        const spacing = (width - margin * 2) / (catNodes.length + 1);

        catNodes.forEach((node, i) => {
            node.targetX = margin + spacing * (i + 1);
            node.targetY = y;
        });

        laneIndex++;
    }
}

// ============================================
// DRAWING
// ============================================

function draw() {
    background(15);
    time += 0.01;

    // Update node positions with easing
    for (const node of nodes) {
        node.x += (node.targetX - node.x) * TRANSITION_SPEED;
        node.y += (node.targetY - node.y) * TRANSITION_SPEED;
    }

    // Draw based on view
    switch (currentView) {
        case 'radial':
            drawRadialView();
            break;
        case 'grid':
            drawGridView();
            break;
        case 'stream':
            drawStreamView();
            break;
    }

    // Check hover
    checkHover();
}

function drawRadialView() {
    const cx = width / 2;
    const cy = height / 2;

    // Draw subtle orbital rings
    noFill();
    stroke(255, 8);
    strokeWeight(1);
    for (let r = 80; r < min(width, height) * 0.45; r += 60) {
        ellipse(cx, cy, r * 2, r * 2);
    }

    // Draw category labels at edge
    const visibleNodes = nodes.filter(n => enabledCategories.has(n.category));
    const byCategory = {};
    for (const node of visibleNodes) {
        if (!byCategory[node.category]) byCategory[node.category] = [];
        byCategory[node.category].push(node);
    }

    const categoryKeys = Object.keys(byCategory);
    const categoryAngleStep = TWO_PI / categoryKeys.length;

    categoryKeys.forEach((catKey, catIndex) => {
        const angle = catIndex * categoryAngleStep - HALF_PI;
        const labelRadius = min(width, height) * 0.44;
        const lx = cx + cos(angle) * labelRadius;
        const ly = cy + sin(angle) * labelRadius;

        fill(100);
        noStroke();
        textAlign(CENTER, CENTER);
        textSize(10);
        text(sensorData[catKey]?.name || catKey, lx, ly);
    });

    // Draw connection lines
    stroke(255, 15);
    strokeWeight(1);
    for (const node of visibleNodes) {
        if (!enabledCategories.has(node.category)) continue;
        line(cx, cy, node.x, node.y);
    }

    // Draw center
    noStroke();
    fill(255, 20);
    ellipse(cx, cy, 8, 8);

    // Draw nodes
    drawNodes(visibleNodes);
}

function drawGridView() {
    const visibleNodes = nodes.filter(n => enabledCategories.has(n.category));
    drawNodes(visibleNodes);
}

function drawStreamView() {
    const visibleNodes = nodes.filter(n => enabledCategories.has(n.category));
    const margin = 80;
    const laneHeight = (height - margin * 2) / (enabledCategories.size || 1);

    // Draw lane backgrounds
    let laneIndex = 0;
    const drawnCategories = new Set();

    for (const node of visibleNodes) {
        if (drawnCategories.has(node.category)) continue;
        drawnCategories.add(node.category);

        const y = margin + laneHeight * laneIndex;
        const col = hexToRgb(node.color);

        // Lane background
        noStroke();
        fill(col.r, col.g, col.b, 5);
        rect(0, y, width, laneHeight);

        // Lane label
        fill(col.r, col.g, col.b, 150);
        textAlign(LEFT, CENTER);
        textSize(11);
        text(node.categoryName, 20, y + laneHeight / 2);

        // Flowing line
        stroke(col.r, col.g, col.b, 30);
        strokeWeight(2);
        noFill();
        beginShape();
        for (let x = 0; x < width; x += 10) {
            const waveY = y + laneHeight / 2 + sin(x * 0.02 + time + laneIndex) * 15;
            vertex(x, waveY);
        }
        endShape();

        laneIndex++;
    }

    // Draw nodes
    drawNodes(visibleNodes);
}

function drawNodes(visibleNodes) {
    for (const node of visibleNodes) {
        const sensor = getSensorData(node.id);
        if (!sensor) continue;

        const col = hexToRgb(node.color);
        const percent = sensor.percent || 50;
        const baseSize = currentView === 'grid' ? 50 : 30;
        const size = baseSize + (percent / 100) * 20;

        const isHovered = hoveredSensor === node.id;
        const isSelected = selectedSensor === node.id;

        // Outer glow
        if (isHovered || isSelected) {
            noStroke();
            fill(col.r, col.g, col.b, 20);
            ellipse(node.x, node.y, size + 30, size + 30);
        }

        // Node circle
        noStroke();
        fill(col.r, col.g, col.b, isHovered ? 200 : 120);
        ellipse(node.x, node.y, size, size);

        // Inner circle showing value
        fill(col.r, col.g, col.b, 255);
        const innerSize = size * (percent / 100) * 0.7;
        ellipse(node.x, node.y, innerSize, innerSize);

        // Value text for grid view
        if (currentView === 'grid' || isHovered) {
            fill(255);
            textAlign(CENTER, CENTER);
            textSize(isHovered ? 14 : 11);
            textStyle(BOLD);
            text(sensor.value, node.x, node.y);
            textStyle(NORMAL);

            if (currentView === 'grid') {
                fill(200);
                textSize(9);
                text(sensor.name, node.x, node.y + size / 2 + 15);
                fill(100);
                textSize(8);
                text(sensor.unit, node.x, node.y + size / 2 + 28);
            }
        }

        // Pulse animation for high values
        if (percent > 70) {
            noFill();
            stroke(col.r, col.g, col.b, 50 * (1 - (time % 1)));
            strokeWeight(2);
            const pulseSize = size + (time % 1) * 30;
            ellipse(node.x, node.y, pulseSize, pulseSize);
        }
    }
}

function getSensorData(sensorId) {
    for (const category of Object.values(sensorData)) {
        for (const sensor of category.sensors) {
            if (sensor.id === sensorId) return sensor;
        }
    }
    return null;
}

// ============================================
// INTERACTION
// ============================================

function checkHover() {
    hoveredSensor = null;
    const tooltip = document.getElementById('tooltip');

    for (const node of nodes) {
        if (!enabledCategories.has(node.category)) continue;

        const d = dist(mouseX, mouseY, node.x, node.y);
        const sensor = getSensorData(node.id);
        const size = sensor ? 30 + (sensor.percent / 100) * 20 : 30;

        if (d < size / 2 + 10) {
            hoveredSensor = node.id;

            if (sensor) {
                tooltip.innerHTML = `
                    <div class="tooltip-name">${sensor.name}</div>
                    <div>
                        <span class="tooltip-value">${sensor.value}</span>
                        <span class="tooltip-unit">${sensor.unit}</span>
                    </div>
                    <div class="tooltip-category">${node.categoryName}</div>
                `;
                tooltip.classList.remove('hidden');
                tooltip.style.left = (mouseX + 15) + 'px';
                tooltip.style.top = (mouseY - 10) + 'px';

                updateDetailPanel(node, sensor);
            }
            return;
        }
    }

    tooltip.classList.add('hidden');
}

function mousePressed() {
    if (hoveredSensor) {
        selectedSensor = hoveredSensor;
        const node = nodes.find(n => n.id === selectedSensor);
        const sensor = getSensorData(selectedSensor);
        if (node && sensor) {
            updateDetailPanel(node, sensor);
        }
    }
}

function updateDetailPanel(node, sensor) {
    const content = document.getElementById('detail-content');
    const hint = document.getElementById('detail-hint');

    hint.textContent = node.categoryName;

    content.innerHTML = `
        <div class="detail-card">
            <div class="detail-card-header">
                <div class="detail-card-color" style="background: ${node.color}"></div>
                <span class="detail-card-category">${node.categoryName}</span>
            </div>
            <div class="detail-card-name">${sensor.name}</div>
            <div class="detail-card-value">${sensor.value}</div>
            <div class="detail-card-unit">${sensor.unit}</div>
            <div class="detail-card-bar">
                <div class="detail-card-bar-fill" style="width: ${sensor.percent}%; background: ${node.color}"></div>
            </div>
            <div class="detail-card-range">
                <span>${sensor.min}</span>
                <span>${sensor.max}</span>
            </div>
            <div class="detail-card-meta">
                <div class="detail-card-meta-item">
                    <span class="detail-card-meta-label">Sensor ID</span>
                    <span class="detail-card-meta-value">${sensor.id.slice(-12)}</span>
                </div>
                <div class="detail-card-meta-item">
                    <span class="detail-card-meta-label">Source</span>
                    <span class="detail-card-meta-value">${sensor.source}</span>
                </div>
                <div class="detail-card-meta-item">
                    <span class="detail-card-meta-label">Updated</span>
                    <span class="detail-card-meta-value">${formatTime(sensor.timestamp)}</span>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// UI MANAGEMENT
// ============================================

function renderCategoryFilters() {
    const container = document.getElementById('category-filters');
    container.innerHTML = '';

    for (const [key, category] of Object.entries(sensorData)) {
        const item = document.createElement('div');
        item.className = 'category-item active';
        item.dataset.category = key;

        item.innerHTML = `
            <div class="category-color" style="background: ${category.color}"></div>
            <div class="category-info">
                <div class="category-name">${category.name}</div>
                <div class="category-count">${category.sensors.length} sensors</div>
            </div>
            <div class="category-toggle"></div>
        `;

        item.addEventListener('click', () => toggleCategory(key));
        container.appendChild(item);
    }
}

function toggleCategory(key) {
    const item = document.querySelector(`.category-item[data-category="${key}"]`);

    if (enabledCategories.has(key)) {
        enabledCategories.delete(key);
        item.classList.remove('active');
        item.classList.add('disabled');
    } else {
        enabledCategories.add(key);
        item.classList.add('active');
        item.classList.remove('disabled');
    }

    calculatePositions();
    updateStats();
}

function setView(view) {
    currentView = view;

    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });

    calculatePositions();
}

function setupEventListeners() {
    // View buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => setView(btn.dataset.view));
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === '1') setView('radial');
        if (e.key === '2') setView('grid');
        if (e.key === '3') setView('stream');
    });
}

function updateStats() {
    const activeSensors = nodes.filter(n => enabledCategories.has(n.category)).length;
    document.getElementById('stat-sensors').textContent = activeSensors;
    document.getElementById('stat-points').textContent = dataPoints.toLocaleString();
    document.getElementById('stat-update').textContent = lastUpdate ? formatTime(lastUpdate) : '--';
}

function updateClock() {
    const now = new Date();
    document.getElementById('clock').textContent = now.toLocaleTimeString('en-GB', { hour12: false });
}

function updateConnectionStatus(status) {
    const dot = document.querySelector('.live-dot');
    const text = document.getElementById('status-text');

    dot.className = 'live-dot ' + status;

    switch (status) {
        case 'connected':
            text.textContent = 'Live';
            break;
        case 'error':
            text.textContent = 'Error';
            break;
        default:
            text.textContent = 'Connecting';
    }

    // Update data mode
    const modeEl = document.getElementById('data-mode');
    const firstCat = Object.values(sensorData)[0];
    const firstSensor = firstCat?.sensors?.[0];

    if (firstSensor?.source === 'live') {
        modeEl.textContent = 'Live Data';
        modeEl.classList.add('live');
    } else {
        modeEl.textContent = 'Mock Data';
        modeEl.classList.remove('live');
    }
}

// ============================================
// UTILITIES
// ============================================

function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : { r: 255, g: 255, b: 255 };
}

function formatTime(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
