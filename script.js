// Smart City Dashboard - JavaScript

const API_BASE = '/api';

// Fallback city nodes (used if API is not ready)
const FALLBACK_NODES = [
    { id: "A", name: "Central Hospital", type: "hospital", x: 100, y: 100 },
    { id: "B", name: "Main Fire Station", type: "fire_station", x: 300, y: 80 },
    { id: "C", name: "Police HQ", type: "police_station", x: 500, y: 120 },
    { id: "D", name: "Downtown Intersection", type: "intersection", x: 200, y: 200 },
    { id: "E", name: "Commercial Center", type: "commercial", x: 400, y: 220 },
    { id: "F", name: "City Park", type: "park", x: 150, y: 350 },
    { id: "G", name: "Industrial Zone", type: "industrial", x: 350, y: 380 },
    { id: "H", name: "Residential Area North", type: "residential", x: 550, y: 300 },
    { id: "I", name: "School District", type: "school", x: 250, y: 480 },
    { id: "J", name: "South Hospital", type: "hospital", x: 450, y: 450 },
    { id: "K", name: "West Intersection", type: "intersection", x: 50, y: 250 },
    { id: "L", name: "East Residential", type: "residential", x: 600, y: 450 }
];

const FALLBACK_EDGES = [
    { from: "A", to: "D", weight: 3, distance: 2.5 },
    { from: "A", to: "K", weight: 4, distance: 3.0 },
    { from: "B", to: "D", weight: 2, distance: 1.5 },
    { from: "B", to: "E", weight: 3, distance: 2.0 },
    { from: "C", to: "E", weight: 2, distance: 1.8 },
    { from: "C", to: "H", weight: 4, distance: 3.5 },
    { from: "D", to: "E", weight: 2, distance: 1.5 },
    { from: "D", to: "F", weight: 3, distance: 2.2 },
    { from: "E", to: "G", weight: 3, distance: 2.0 },
    { from: "E", to: "H", weight: 3, distance: 2.5 },
    { from: "F", to: "G", weight: 4, distance: 3.0 },
    { from: "F", to: "K", weight: 2, distance: 1.5 },
    { from: "F", to: "I", weight: 3, distance: 2.5 },
    { from: "G", to: "I", weight: 2, distance: 1.8 },
    { from: "G", to: "J", weight: 3, distance: 2.2 },
    { from: "H", to: "J", weight: 4, distance: 3.0 },
    { from: "H", to: "L", weight: 3, distance: 2.5 },
    { from: "I", to: "J", weight: 3, distance: 2.0 },
    { from: "J", to: "L", weight: 3, distance: 2.2 }
];

// State
let cityNodes = [];
let cityEdges = [];
let currentRoute = [];

// DOM Elements - will be initialized after DOM loads
let requestForm, submitBtn, responseContainer, modulesContainer, canvas, ctx;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    // Get DOM elements
    requestForm = document.getElementById('requestForm');
    submitBtn = document.getElementById('submitBtn');
    responseContainer = document.getElementById('responseContainer');
    modulesContainer = document.getElementById('modulesContainer');
    canvas = document.getElementById('cityMap');
    ctx = canvas.getContext('2d');
    
    // Use fallback data for city graph
    cityNodes = FALLBACK_NODES;
    cityEdges = FALLBACK_EDGES;
    
    setupEventListeners();
    drawCityMap();
    
    // Try to load from API in background
    fetch(`${API_BASE}/nodes`)
        .then(res => res.ok ? res.json() : Promise.reject())
        .then(data => {
            if (data.nodes) {
                cityNodes = data.nodes;
                drawCityMap();
            }
        })
        .catch(() => {});
});

// Setup event listeners
function setupEventListeners() {
    // Form submission
    requestForm.addEventListener('submit', handleSubmit);
    
    // Slider value displays
    document.getElementById('severity').addEventListener('input', (e) => {
        document.getElementById('severityValue').textContent = e.target.value;
    });
    
    document.getElementById('timeSensitivity').addEventListener('input', (e) => {
        document.getElementById('timeSensitivityValue').textContent = e.target.value;
    });
    
    document.getElementById('trafficDensity').addEventListener('input', (e) => {
        document.getElementById('trafficDensityValue').textContent = (e.target.value / 100).toFixed(2);
    });
}

// Handle form submission
async function handleSubmit(e) {
    e.preventDefault();
    
    const formData = {
        vehicle_type: document.getElementById('vehicleType').value,
        category: document.getElementById('category').value,
        current_location: document.getElementById('currentLocation').value,
        destination: document.getElementById('destination').value,
        severity: parseInt(document.getElementById('severity').value),
        time_sensitivity: parseInt(document.getElementById('timeSensitivity').value),
        traffic_density: parseFloat(document.getElementById('trafficDensity').value) / 100
    };
    
    // Validate different locations
    if (formData.current_location === formData.destination) {
        showError('Current location and destination must be different.');
        return;
    }
    
    submitBtn.disabled = true;
    submitBtn.textContent = 'Processing...';
    showLoading();
    resetModules();
    
    try {
        const response = await fetch(`${API_BASE}/process`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Request failed');
        }
        
        const result = await response.json();
        displayResponse(result);
        updateModules(result.modules_activated);
        
        // Update map with route
        if (result.route && result.route.path) {
            currentRoute = result.route.path;
            drawCityMap();
        }
        
    } catch (error) {
        showError(error.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Process Request';
    }
}

// Show loading state
function showLoading() {
    responseContainer.innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            <p>Processing request through AI modules...</p>
        </div>
    `;
}

// Show error message
function showError(message) {
    responseContainer.innerHTML = `
        <div class="error-message">
            <strong>Error:</strong> ${message}
        </div>
    `;
}

// Display response
function displayResponse(result) {
    let html = '';
    
    // Priority Section
    if (result.priority) {
        const priorityClass = result.priority.priority_level.toLowerCase();
        html += `
            <div class="response-section priority-${priorityClass}">
                <h3>Priority Assessment</h3>
                <p>
                    <span class="badge ${priorityClass}">${result.priority.priority_level}</span>
                </p>
                <p>Score: ${(result.priority.priority_score * 100).toFixed(1)}%</p>
                <p>Confidence: ${(result.priority.confidence * 100).toFixed(1)}%</p>
            </div>
        `;
    }
    
    // Route Section
    if (result.route && result.route.path && result.route.path.length > 0) {
        html += `
            <div class="response-section">
                <h3>Route Information</h3>
                <p><strong>Algorithm:</strong> ${result.route.algorithm_used}</p>
                <p><strong>Travel Time:</strong> ${result.route.total_cost.toFixed(1)} minutes</p>
                <p><strong>Nodes Explored:</strong> ${result.route.nodes_explored}</p>
                <div class="route-path">
        `;
        
        result.route.path_names.forEach((name, i) => {
            html += `<span class="route-node">${name}</span>`;
            if (i < result.route.path_names.length - 1) {
                html += `<span class="route-arrow">→</span>`;
            }
        });
        
        html += `</div></div>`;
    }
    
    // Policy Section
    if (result.policy) {
        const authClass = result.policy.is_authorized ? 'success' : 'error';
        html += `
            <div class="response-section">
                <h3>Policy Check</h3>
                <p>
                    Authorization: 
                    <span class="badge ${authClass}">${result.policy.is_authorized ? 'Approved' : 'Denied'}</span>
                </p>
        `;
        
        if (result.policy.applicable_rules && result.policy.applicable_rules.length > 0) {
            html += `<div class="rules-list">`;
            result.policy.applicable_rules.forEach(rule => {
                html += `<div class="rule-item">${rule}</div>`;
            });
            html += `</div>`;
        }
        
        if (result.policy.special_permissions && result.policy.special_permissions.length > 0) {
            html += `<p><strong>Permissions:</strong> ${result.policy.special_permissions.join(', ')}</p>`;
        }
        
        html += `</div>`;
    }
    
    // Scheduling Section
    if (result.scheduling && result.scheduling.signal_controls && result.scheduling.signal_controls.length > 0) {
        html += `
            <div class="response-section">
                <h3>Signal Control</h3>
                <p>Optimization Score: ${(result.scheduling.optimization_score * 100).toFixed(1)}%</p>
                <div class="signal-list">
        `;
        
        result.scheduling.signal_controls.forEach(signal => {
            html += `
                <div class="signal-item">
                    <span>${signal.intersection}</span>
                    <span>${signal.green_duration}s ${signal.priority_override ? '(Override)' : ''}</span>
                </div>
            `;
        });
        
        html += `</div></div>`;
    }
    
    // Final Message
    html += `
        <div class="response-section">
            <h3>Summary</h3>
            <p style="white-space: pre-line;">${result.final_message}</p>
        </div>
    `;
    
    responseContainer.innerHTML = html;
}

// Reset module cards
function resetModules() {
    const moduleCards = document.querySelectorAll('.module-card');
    moduleCards.forEach(card => {
        card.className = 'module-card inactive';
        const timeEl = card.querySelector('.time');
        if (timeEl) timeEl.remove();
    });
}

// Update module cards based on execution
function updateModules(modules) {
    const moduleNames = ['Preprocessing', 'ANN Priority', 'Knowledge Base', 'Search Navigation', 'CSP Scheduler', 'Response'];
    const moduleCards = document.querySelectorAll('.module-card');
    
    moduleCards.forEach((card, index) => {
        const moduleName = moduleNames[index];
        const moduleData = modules.find(m => m.module_name === moduleName);
        
        if (moduleData && moduleData.activated) {
            card.className = 'module-card active';
            
            // Add execution time
            let timeEl = card.querySelector('.time');
            if (!timeEl) {
                timeEl = document.createElement('div');
                timeEl.className = 'time';
                card.appendChild(timeEl);
            }
            timeEl.textContent = `${moduleData.execution_time_ms.toFixed(2)}ms`;
        }
    });
}

// Draw city map on canvas
function drawCityMap() {
    const scale = Math.min(canvas.width / 700, canvas.height / 550);
    const offsetX = 50;
    const offsetY = 30;
    
    // Clear with dark background
    ctx.fillStyle = '#0d0d0d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw edges
    cityEdges.forEach(edge => {
        const fromNode = cityNodes.find(n => n.id === edge.from);
        const toNode = cityNodes.find(n => n.id === edge.to);
        
        if (fromNode && toNode) {
            const isOnRoute = currentRoute.includes(edge.from) && currentRoute.includes(edge.to) &&
                Math.abs(currentRoute.indexOf(edge.from) - currentRoute.indexOf(edge.to)) === 1;
            
            ctx.beginPath();
            ctx.moveTo(fromNode.x * scale + offsetX, fromNode.y * scale + offsetY);
            ctx.lineTo(toNode.x * scale + offsetX, toNode.y * scale + offsetY);
            
            if (isOnRoute) {
                ctx.strokeStyle = '#3498db';
                ctx.lineWidth = 4;
            } else {
                ctx.strokeStyle = '#333';
                ctx.lineWidth = 2;
            }
            
            ctx.stroke();
            
            // Draw weight label
            const midX = (fromNode.x + toNode.x) / 2 * scale + offsetX;
            const midY = (fromNode.y + toNode.y) / 2 * scale + offsetY;
            ctx.fillStyle = '#666';
            ctx.font = '10px sans-serif';
            ctx.fillText(edge.weight, midX, midY);
        }
    });
    
    // Draw nodes
    cityNodes.forEach(node => {
        const x = node.x * scale + offsetX;
        const y = node.y * scale + offsetY;
        const isOnRoute = currentRoute.includes(node.id);
        const radius = isOnRoute ? 18 : 14;
        
        // Node circle
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = getNodeColor(node.type, isOnRoute);
        ctx.fill();
        
        if (isOnRoute) {
            ctx.strokeStyle = '#2980b9';
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        
        // Node label
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(node.id, x, y + 4);
        
        // Node name below
        ctx.font = '10px sans-serif';
        ctx.fillStyle = '#888';
        ctx.fillText(node.name, x, y + radius + 12);
    });
}

// Get node color based on type
function getNodeColor(type, isOnRoute) {
    if (isOnRoute) {
        return '#3498db';
    }
    
    const colors = {
        'hospital': '#e74c3c',
        'fire_station': '#e67e22',
        'police_station': '#3498db',
        'intersection': '#95a5a6',
        'commercial': '#9b59b6',
        'park': '#27ae60',
        'industrial': '#7f8c8d',
        'residential': '#1abc9c',
        'school': '#f39c12'
    };
    
    return colors[type] || '#95a5a6';
}

// Handle window resize
window.addEventListener('resize', () => {
    drawCityMap();
});
