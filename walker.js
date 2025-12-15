const modes = [
    {name:"pedestrian",maxSpeed:5, acceleration:1, decceleration:1,friction:0.01,turningSpeed:90,marker:"default"},
    {name:"car",maxSpeed:100,acceleration:10,decceleration:20,friction:0.8,turningSpeed:90,marker:"markers/car.png"},
    {name:"bus",maxSpeed:50,acceleration:5,decceleration:20,friction:1,turningSpeed:90,marker:"default"},
    {name:"scooter",maxSpeed:25,acceleration:3,decceleration:5,friction:1,turningSpeed:90,marker:"default"},
    {name:"train",maxSpeed:360,acceleration:10,decceleration:20,friction:1,turningSpeed:30,marker:"markers/train.png"},
    {name:"e-bicycle",maxSpeed:25, acceleration:2,decceleration:5,friction:1,turningSpeed:90,marker:"default"},
    {name:"bicycle",maxSpeed:25,acceleration:2,decceleration:5,friction:1,turningSpeed:90,marker:"default"},
    {name:"motorcycle",maxSpeed:100,acceleration:30,decceleration:20,friction:1,turningSpeed:90,marker:"default"},
    {name:"airplane",maxSpeed:870,acceleration:30,decceleration:20,friction:0.01,turningSpeed:30,marker:"markers/airplane.png"}
];
 
class Walker {
    constructor(latitude, longitude) {
        this.latitude = latitude;
        this.longitude = longitude;
        this.speed = 0;
        this.direction = 0;
        this.turningSpeed = 120;
        this.friction = 3;
        this.decceleration = 20;
        this.acceleration = 10;
        this.maxSpeed = 20;
        this.updateInterval = 50;
        this.minSpeed_ms = 0.01;

        this.setMaxSpeedKmH(100);
    }

    setPosition(latitude, longitude){
        this.latitude = latitude;
        this.longitude = longitude;
    }

    setAcceleration(acceleration){
        this.acceleration = acceleration;
    }

    setDecceleration(decceleration){
        this.decceleration = decceleration;
    }

    setFriction(friction){
        this.friction = friction;
    }
    
    setSpeedKmH(speed){
        var speedMs = speed / 3.6;
        this.speed = speedMs;
    }

    setMaxSpeedKmH(speed){
        var speedMs = speed / 3.6;
        this.maxSpeed = speedMs;
    }

    setTurningSpeed(turningSpeed){
        this.turningSpeed = turningSpeed;
    }

    getSpeedKmH(){
        return this.speed * 3.6;
    }

    getDirectionInDegrees(){
        return this.direction * 180 / Math.PI;
    }

    getPosition(){
        return [this.latitude, this.longitude];
    }

    //110.574 km per degree
    toLatDelta(dy_m){
        //console.log("dy_km: " + dy_km);
        //console.log("dy_km / 110574: " + dy_km / 110574);
        return dy_m / 110574;
    }

    // For Osnabrük 111320 * Math.cos(52,27) = 68121 km per degree
    toLonDelta(lat, dx_m){
        //console.log("dx_km: " + dx_km);
        //console.log("dx_km / (111320 * Math.cos(lat)): " + dx_km / (111320 * Math.cos(lat)));
        return dx_m / (111320 * Math.cos(lat* Math.PI / 180));
    }

    applyFriction(){
        //console.log("Applying friction");
        var timeScale = this.updateInterval / 1000;
        this.speed -= (this.friction*timeScale);
        //console.log("Speed: " + this.speed + " Friction: " + this.friction + " timeScale: " + timeScale);
        if (this.speed < this.minSpeed_ms) {
            this.speed = 0;
        }
    }

    update() {
        var timeScale = this.updateInterval / 1000;
        this.applyFriction();
        //console.log("Speed: " + this.speed + " Direction: " + this.direction + " Degrees per second: " + degreesPerSecond);

        if(this.speed > this.minSpeed_ms){
            /*const dx = degreesPerSecond * timeScale * Math.cos(this.direction);
            const dy = degreesPerSecond * timeScale * Math.sin(this.direction);*/

            const d = this.speed * timeScale;
            const dx = d * Math.cos(this.direction);
            const dy = d * Math.sin(this.direction);

            this.latitude += this.toLatDelta(dy);
            this.longitude += this.toLonDelta(this.latitude,dx);
        }
    }

    accelerate() {
        var timeScale = this.updateInterval / 1000;
        // Increase speed up to the maximum speed
        if (this.speed < this.maxSpeed) {
            console.log("accelerating");
            console.log("acceleration: " + this.acceleration + " timeScale: " + timeScale);
            this.speed += (this.acceleration * timeScale);
            console.log("Speed: " + this.speed);
        }
    }

    decelerate() {
        var timeScale = this.updateInterval / 1000;
        // Decrease speed down to 0
        if (this.speed > 0) {
            this.speed -= (this.decceleration * timeScale);
        }
    }

    turnRight() {
        var timeScale = this.updateInterval / 1000;
        this.direction -= this.turningSpeed * timeScale * Math.PI / 180;
    }

    turnLeft() {
        var timeScale = this.updateInterval / 1000;
        this.direction += this.turningSpeed * timeScale * Math.PI / 180;
    }
}

class VehicleOverlay{
    constructor(walker,canvasId,scaleFactor){
        this.scaleFactor = scaleFactor;
        this.canvasId = canvasId;
        this.walker = walker;
        this.vehicleImage = null;
        this.updateImage();
        this.setupCanvas();
    }
    
    setupCanvas(){
        let canvas = document.getElementById(this.canvasId);
        var outerWidth = canvas.width;
        var outerHeight = canvas.height;
        console.log("Canvas width: " + outerWidth);
        console.log("Canvas height: " + outerHeight);

        canvas.width = outerWidth * this.scaleFactor;
        canvas.height = outerHeight * this.scaleFactor;
    }

    updateImage(url="default"){
        if(url == "default"){
            url = "markers/marker.png";
        }
        this.vehicleImage = new Image();
        this.vehicleImage.src = url;
        this.vehicleImage.onload = function(){
        }
    }

    draw(){
        if(this.vehicleImage == null){
            return;
        }
        else{
            var canvas = document.getElementById(this.canvasId);
            var ctx = canvas.getContext('2d');
                
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.stroke();
        
            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate(-this.walker.direction + Math.PI / 2);
            ctx.drawImage(this.vehicleImage, -this.vehicleImage.width / 2, -this.vehicleImage.height / 2);
                
            ctx.restore();
        }
}
}