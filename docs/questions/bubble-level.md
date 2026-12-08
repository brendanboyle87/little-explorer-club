# How do they make the bubble level tool?

Category: How things work (`how-things-work`)
Experience ID: `bubble-level`

## Question

> How do they make the bubble level tool?

## Answer and play

Makers shape a clear vial, partially fill and seal it, then carefully align it in
its straight frame. A small pocket of air becomes the bubble.

Tap the drop → seal → frame. Each touch adds a visible part and a spoken line.
Then move the big tilt slider: the bubble floats to the raised end. Center it
between the marks for a check mark and discovery narration. Replay repeats the
last line; reset rebuilds from an empty tube; back/resume preserves assembly and
tilt. Keyboard arrows/Home/End also control tilt. Ten cached module clips use
`af_heart` at 0.92; the 53 legacy clips remain unchanged.

At the filling step, a nozzle animation shows measured partial filling. The
plus/minus drops change the air-pocket size; the bottle button explains liquid
mixtures and dye. Sealing returns to the factory's chosen fill amount.
After assembly, Tilt phone opts into device orientation; a native permission
prompt may appear. Hold the screen facing up like a tray and lift either end.
The slider remains available, and moving it takes control back immediately.

## Sources and teaching limits

Primary sources checked October 20, 2026:

- [Johnson Level: vial construction](https://www.johnsonlevel.com/News/SpiritLevelsVialsPitchLev):
  barrel geometry, partial filling/bubble size, sealing, marking and mounting.
- [Hultafors: spirit-level vials](https://hultafors.com/en-gb/blogs/articles/vials-the-vital-components-in-a-spirit-level):
  makers use oil or alcohol so the bubble can move freely; recipes vary.
- [STABILA Type 80 AS](https://www.stabila.com/en/products/details/type-80-as-spirit-level.html):
  acrylic vial, shaped inner contour, straight aluminium frame and permanent
  alignment between vial and measuring surface.
- [Manufacturer patent EP0455979B1](https://patents.google.com/patent/EP0455979B1/en):
  one manufacturing method uses moulded parts, a barrel-shaped cavity containing
  liquid/gas, and sealed ends. This is an example method, not a universal recipe.
- [Johnson Level: using a torpedo level](https://www.johnsonlevel.com/News/TorpedoLevel):
  the bubble floats to the top of the vial.

The cutaway, barrel curve and bubble are greatly enlarged. Slider position and
bubble displacement are illustrative, not calibrated angles or tolerances. The
bubble moves immediately, rather than modelling fluid settling. Green represents
coloured factory vial fluid, not a home water recipe. Materials, filling and
sealing methods differ by maker; this is a simplified assembly sequence. The
alignment/check is narrated, not a separate precision calibration activity.
The filling nozzle is a conceptual animation, not a particular factory machine.
Plus/minus changes bubble width to illustrate air volume; it is not a calibrated
volume calculation. Sealing chooses a standard fill so the finished bubble fits
the existing marks. No real-tool disassembly is asked.

Technical references for optional motion control:

- [W3C Device Orientation and Motion](https://www.w3.org/TR/orientation-event/):
  fixed device coordinate frame, beta/gamma rotations, secure context and sensor
  permissions. Projecting gravity onto screen-right handles screen rotation.
- [MDN permission request](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static):
  request permission from a user tap where that method exists. Other supporting
  browsers can provide events without this method.

Motion starts only after a tap, is not persisted across visits, and stops on
reset, leaving, hiding the page or moving the slider. Invalid readings are ignored.
Denial, API failure, absent sensors or four seconds without valid samples return
to the slider. A small center dead zone avoids jitter. No compass, camera,
location, data storage or transmission is involved. This is a teaching toy,
not a precision level. Physical iOS/Android sensor testing remains the parent's
browser check; local tests supply synthetic orientation events.
