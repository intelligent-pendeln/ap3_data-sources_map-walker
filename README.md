# Map Walker
This is a little tool to generate gps trajectories. I got tired of drawing on (Geojson.io)[http://geojson.io] and decided to make this tool.
It is basically a little game, where you can drive a marker around on a map. If loggin is started, the marker will leave a trail of points. When you are done, you can download the trail as a GeoJSON or CSV file.
I hope you find it useful.
![alt text](docs/Screenshot.jpg)

## How to use it
The program is a little web app and has to be provided by a server.
You can also use the live Demo on [github pages](https://intelligent-pendeln.github.io/ap3_data-sources_map-walker/).
However, at least on Windows you can just open the index.html file in your browser and it will work.
If that does not work, or you want to do some development work on the project, i suggest getting visual studio code and the "Live Server" extension. Open the project in visual studio code and start the live server. The project will open in your browser. You can now start using the tool.
## Inputs
Keyboard WASD keys.

## Output
The resulting data is kepler ready and follows our IIP project trajectory format with a mode of transport and a device and session id per trajectory.
![alt text](docs/result.png)