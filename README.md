# SMART BOWLING — 3D models

Independent, standalone 3D catalogue. There are no links to the maintenance application in the viewer. Only public model geometry, catalogue metadata, generated previews and viewer UI live here. No club data, keys, account records or database credentials.

- Live: https://smart-bowling.github.io/smart-bowling-3d/
- `latest.json`: stable, uncached version manifest consumed by the standalone website.
- `releases/<version>/`: immutable catalogue, geometry, thumbnails and standalone viewer.
- Update the model, regenerate the atlas, validate all catalogue entries, add the version and update `latest.json` together. Do not change the maintenance repository or database for any 3D update.
- Current release includes the corrected taller ear of 070-006-015 and its coaxial ball stud/cable endpoint. Dimensions are visual estimates, not manufacturing CAD.

Run `node tools/generate-3d-previews.cjs releases/<version>` to regenerate the atlas; use Node, g++ and Python Pillow.
