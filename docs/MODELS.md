# How the vehicles are made

There are no model files. Each vehicle is drawn by code when the game starts, in `src/ui.js`:

- `kit(type)` gives the building blocks: boxes, cylinders, plates cut from a side outline, shapes lofted from one outline to another, running gear, and copies mirrored left and right.
- `shape(type)` puts them together, one branch for each vehicle, in metres, with the front toward minus z.
- `nearGeo` and `nearby` make the full version for close range. Versions with fewer triangles are used further off.
- Aircraft are lofted from a table of rings along the fuselage.
- `PAINTS` holds each army's colours. Colour is stored on the corners, so one material draws a whole vehicle.

## Checking them

    python3 tools/pictures/models.py "BMD2F:vd,BMP2:sz" .6,2.2,3.7,5.4

This writes a sheet to `out/` with each vehicle from the angles you ask for, and prints its triangles. Hold it beside photographs of the real thing from the same angles and compare, in this order: overall length to height, the number and spacing of the road wheels, where the turret sits, the shape of the turret from above, the slope of the front, then hatches, boxes and aerials. **This is done by eye.** No program scores the likeness, and the photographs are not in the repository because they belong to other people.

`npm test` checks one thing: that every vehicle and aircraft a side can bring has a drawing. A missing one used to turn silently into the default tank.

`python3 tools/pictures/triangles.py us,vd` prints how much a phone has to draw in the worst views.
