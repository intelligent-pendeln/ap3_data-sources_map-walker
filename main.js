var marker = null;
var map = null;
var markerLayer = null;
var osnabrueck = [52.2799, 8.0472];
var hamburg = [53.5508329,9.9642213];
var startPosition = osnabrueck;
var choosenMode = modes[0];
var recordingActive = false;

var timeOffsetSeconds = 0; // global time offset in seconds

const walker = new Walker(startPosition[0], startPosition[1]);
var vehicleOverlay = new VehicleOverlay(walker, 'vehicleCanvas', 6);

// Data Logging Functions //
var geoJsonData = {
    type: 'FeatureCollection',
    features: []
};

var currentFeature = {
    type: 'Feature',
    geometry: {
        type: 'LineString',
        coordinates: []
    },
    properties: {
        mode_of_transport: "pedestrian",
        device_id: "D2104152-2F7F-DDB7-67KS-4985DU7882D3",
        session_id: getFirstSessionId()
    }
};

// Logging Functions
function logPosition(){
    var point = walker.getPosition();
    //var timestamp = new Date().toISOString();
    var timestamp = Math.floor(Date.now() / 1000) + timeOffsetSeconds;
    var coordinate = [point[1], point[0], 0, timestamp];
    var coordinates = currentFeature.geometry.coordinates;
    coordinates.push(coordinate);

    currentFeature.geometry.coordinates=coordinates;

    console.log(JSON.stringify(coordinate));
    // Add a marker to the map with the walker's position
    markerLayer.addLayer(L.marker(walker.getPosition()));
    //L.marker(walker.getPosition()).addTo(map);
}

 // --- New helper: random point within radiusMeters around lat/lon ---
function randomPointAround(lat, lon, radiusMeters){
    // uniform in circle
    var r = Math.sqrt(Math.random()) * radiusMeters;
    var theta = Math.random() * 2 * Math.PI;
    // approximate meters -> degrees conversions
    var deltaLat = (r * Math.cos(theta)) / 111320; // meters per degree latitude
    var deltaLon = (r * Math.sin(theta)) / (111320 * Math.cos(lat * Math.PI / 180));
    return [lat + deltaLat, lon + deltaLon];
}

function generateClusterAtCurrentLocation(minutes){
    minutes = Math.floor(minutes);
    if(isNaN(minutes) || minutes <= 0) return;

    // Pause automatic logging to avoid interleaving
    var wasRecording = recordingActive;
    if(wasRecording && loggingTimer){
        clearInterval(loggingTimer);
        loggingTimer = null;
    }

    var base = walker.getPosition(); // [lat, lon]
    var coords = currentFeature.geometry.coordinates;
    // Determine last timestamp (use timeOffset if no previous points)
    var lastTimestamp = coords.length ? coords[coords.length - 1][3] : (Math.floor(Date.now() / 1000) + timeOffsetSeconds);
    var interval = parseInt(document.getElementById('interval').value, 10);
    if (isNaN(interval) || interval <= 0) {
        interval = 1;
    }
    console.log("Interval for logging: " + interval + " seconds");

    var seconds = minutes * 60;

    var pointsAdded = 0;

    for(var i = 0; i <= seconds; i+= interval){
        console.log("Adding point at t+" + i + "s");
        pointsAdded++;

        var ts = lastTimestamp + i; // one point per minute
        var pt = randomPointAround(base[0], base[1], 12); // 100 m radius
        var coord = [pt[1], pt[0], 0, ts]; // [lon, lat, 0, timestamp]
        coords.push(coord);
        // Add marker for visualization
        if(i%60 === 0){
            markerLayer.addLayer(L.marker([pt[0], pt[1]]));
        }
    }
    console.log("Added " + seconds + " s cludster with " + pointsAdded + " points at " + base[0] + ", " + base[1]);


    currentFeature.geometry.coordinates = coords;

    // Shift global time offset so future calls to logPosition() produce timestamps after the cluster
    var expectedNow = Math.floor(Date.now() / 1000) + timeOffsetSeconds;
    var clusterEnd = lastTimestamp + minutes * 60;
    timeOffsetSeconds += (clusterEnd - expectedNow);

    // Restart logging if it was active
    if(wasRecording){
        var value = document.getElementById('interval').value;
        loggingTimer = setInterval(logPosition, value * 1000);
    }

    // Update UI if needed
    console.log("Generated cluster of " + minutes + " minutes. Time offset now: " + timeOffsetSeconds + "s");
}

function setStartPosition(){
        var lat = parseFloat(document.getElementById('start_position_lat').value);
        var lon = parseFloat(document.getElementById('start_position_lon').value);
        if(!isNaN(lat) && !isNaN(lon)){
            walker.setPosition(lat, lon);
            map.setView([lat, lon]);
            console.log("Set start position to: " + lat + ", " + lon);
        }
}

var loggingTimer = null;
function startRecording(){
    recordingActive = true;
    logPosition()
    // Start recording GPS coordinates
    document.getElementById('startButton').disabled = true;
    document.getElementById('stopButton').disabled = false;

    var value = document.getElementById('interval').value;
    loggingTimer = setInterval(logPosition, value * 1000);

}

function getFirstSessionId(defaultSessionId="bcd7d9ee-9213-41f8-9469-b435457e5806"){
    console.log("Generating new session ID from: " + defaultSessionId);
    let parts = defaultSessionId.split('-');
    var last = parts[parts.length - 1];
    last = Math.floor(Date.now() / 1000).toString(16);
    parts[parts.length - 1] = last.padStart(parts[parts.length - 1].length, '0');
    var newSessionId = parts.join('-');
    console.log("New session ID: " + newSessionId);
    return newSessionId;
}

function getNewSessionId(oldSessionId)
{
    console.log("Generating new session ID from: " + oldSessionId);
    let parts = oldSessionId.split('-');
    let last = parts[parts.length - 1];
    let num = parseInt(last, 16);
    num = isNaN(num) ? 1 : num + 1;
    parts[parts.length - 1] = num.toString(16).padStart(last.length, '0');
    var newSessionId = parts.join('-');
    console.log("New session ID: " + newSessionId);
    return newSessionId;
}

function stopRecording(){
    recordingActive = false;
    // Stop recording GPS coordinates
    document.getElementById('startButton').disabled = false;
    document.getElementById('stopButton').disabled = true;

    mode_of_transport = document.getElementById('mode_input').value;

    clearInterval(loggingTimer);
    loggingTimer = null;
    geoJsonData.features.push(currentFeature);
    oldSessionId = currentFeature.properties.session_id;
    currentFeature = {
        type: 'Feature',
        geometry: {
            type: 'LineString',
            coordinates: []
        },
        properties: {
            mode_of_transport: mode_of_transport,
            device_id: "D2104152-2F7F-DDB7-67KS-4985DU7882D3",
            session_id: getNewSessionId(oldSessionId)
        }
    };

    document.getElementById('trajectoryCounter').innerText = geoJsonData.features.length;
}

function downloadGeojson(){
    // Download the data as a GeoJSON file
    var data = JSON.stringify(geoJsonData);
    var blob = new Blob([data], {type: 'application/json'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'data.geojson';
    a.click();
}

function downloadCsv(){
    // Download the data as a CSV file
    var csvRows = [];
    csvRows.push("longitude,latitude,elevation,timestamp,mode_of_transport,device_id,session_id");
    geoJsonData.features.forEach(feature => {
        var mode = feature.properties.mode_of_transport;
        var deviceId = feature.properties.device_id;
        var sessionId = feature.properties.session_id;
        feature.geometry.coordinates.forEach(coord => {
            csvRows.push(coord.join(",") + "," + mode + "," + deviceId + "," + sessionId);
        });
    });
    var csvData = csvRows.join("\n");
    var blob = new Blob([csvData], {type: 'text/csv'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'data.csv';
    a.click();
}

function clearData(){
    if(recordingActive){
        stopRecording();
    }
    // Clear the data
    geoJsonData = {
        type: 'FeatureCollection',
        features: []
    };
    markerLayer.clearLayers();
    document.getElementById('trajectoryCounter').innerText = geoJsonData.features.length;
    markerLayer.clearLayers();
}

// Map Functions
function initMap() {
    map = L.map('map').setView(startPosition, 12);

    // Add OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors',
        maxZoom: 18
    }).addTo(map);

    markerLayer = L.layerGroup().addTo(map);

    // Create a marker on the map
    //marker = L.marker(map.getCenter()).addTo(map);

    map.setZoom(18);

    // Log GPS coordinates and timestamp every 10 seconds
}

/*
var vehicleImage = null;

function drawOverlay() {
    if(vehicleImage == null){
        vehicleImage = new Image();
        vehicleImage.src = 'marker.png';
        vehicleImage.onload = function(){
            drawOverlay();
        }
        var canvas = document.getElementById('vehicleCanvas');
        var ctx = canvas.getContext('2d');
    }
    else{
        var canvas = document.getElementById('vehicleCanvas');
        var ctx = canvas.getContext('2d');
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.stroke();

        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(walker.direction - Math.PI / 2);
        ctx.drawImage(vehicleImage, -vehicleImage.width / 2, -vehicleImage.height / 2);
        
        ctx.restore();
    }
}*/

function setChoosenMode(){
    console.log("Setting mode to: " + choosenMode.name);
    console.log("Max speed: " + choosenMode.maxSpeed);
    console.log("Acceleration: " + choosenMode.acceleration);
    console.log("Decceleration: " + choosenMode.decceleration);
    //console.log("Turning speed: " + choosenMode.turningSpeed);
    console.log("Friction: " + choosenMode.friction);

    walker.setMaxSpeedKmH(choosenMode.maxSpeed);
    walker.setAcceleration(choosenMode.acceleration);
    walker.setDecceleration(choosenMode.decceleration);
    walker.setFriction(choosenMode.friction);
    walker.setTurningSpeed(choosenMode.turningSpeed);

    vehicleOverlay.updateImage(choosenMode.marker);
}
// UI Functions
function setupModeSelector(){
    var modeSelector = document.getElementById('mode_input');
    for(var i = 0; i < modes.length; i++){
        var option = document.createElement('option');
        option.value = modes[i].name;
        option.innerText = modes[i].name;
        modeSelector.appendChild(option);
    }

    modeSelector.value = modes[1].name;
    choosenMode = modes[1];
    setChoosenMode();

    modeSelector.addEventListener('change', function(){
        console.log("Mode changed");
        modeName = modeSelector.value;
        choosenMode = modes.find(mode => mode.name === modeName);
        setChoosenMode();
        if(recordingActive){
            stopRecording();
            startRecording();
        }
    });
}

function uiTick(){
    document.getElementById('lat_out').innerText = walker.latitude.toFixed(6);
    document.getElementById('lon_out').innerText = walker.longitude.toFixed(6);
    document.getElementById('speed_out').innerText = walker.getSpeedKmH().toFixed(2);
    document.getElementById('rotation_out').innerText = walker.getDirectionInDegrees().toFixed(2);
    document.getElementById('time_out').innerText = new Date((Math.floor(Date.now() / 1000) + timeOffsetSeconds) * 1000).toISOString();
    //drawOverlay();
    vehicleOverlay.draw();
    map.setView(walker.getPosition());
}

// Controls
let rightPressed = false;
let leftPressed = false;
let upPressed = false;
let downPressed = false;

// Listen for keyboard events
document.addEventListener('keydown', (event) => {
    switch (event.key) {
        case 'w':
            upPressed = true;
            break;
        case 's':
            downPressed = true;
            break;
        case 'a':
            leftPressed = true;
            break;
        case 'd':
            rightPressed = true;
            break;
    }

    // handle 'c' key to create cluster
    try {
        if(event.key && event.key.toLowerCase() === 'c'){
            var input = prompt("How many minutes do you want to spend at the current location?");
            if(input !== null){
                var minutes = parseInt(input, 10);
                if(!isNaN(minutes) && minutes > 0){
                    generateClusterAtCurrentLocation(minutes);
                } else {
                    alert("Please enter a valid positive integer number of minutes.");
                }
            }
        }
    } catch (e){
        console.error(e);
    }
});

document.addEventListener('keyup', (event) => {
    switch (event.key) {
        case 'w'://'ArrowUp':
            upPressed = false;
            break;
        case 's'://'ArrowDown':
            downPressed = false;
            break;
        case 'a': //'ArrowLeft':
            leftPressed = false;
            break;
        case 'd': //'ArrowRight':
            rightPressed = false;
            break;
    }
});

function controlTick(){
    if(rightPressed){
        walker.turnRight();
    }
    if(leftPressed){
        walker.turnLeft();
    }
    if(upPressed){
        walker.accelerate();
    }
    if(downPressed){
        walker.decelerate();
    }

    walker.update();
}

function setupUpdates(){
    setInterval(uiTick, 50);
    setInterval(controlTick, walker.updateInterval);
}

console.log("Hello World");

setupModeSelector();
setChoosenMode();
initMap();
setupUpdates();


