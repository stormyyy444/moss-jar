# Moss jar

A moss terrarium in a glass jar, drawn live in 3D in the browser. Small isopods live on the pebble path, and their size, colour, spots, speed and sight change over generations.

Live at [ecosystem.kavya.be](https://ecosystem.kavya.be).

Drag to look around, scroll or pinch to zoom, tap the ground to drop leaves, and tap an isopod to follow it.

## Run it

There is no build step. Serve the `public` folder with any web server:

```
python -m http.server 8449 --bind 127.0.0.1 --directory public
```

- `http://localhost:8449/` is the moss jar, the same page as the live site.
- `http://localhost:8449/worlds.html` adds two more worlds, an aquarium and a night forest. They are in this repo but not on the live site.

## Files

Everything is in `public`:

- `jar.js`, `reef.js`, `night.js`: the three worlds
- `evo.js`: the evolution (genes, food, energy, mutation), separate from the graphics
- `kit.js`: rocks, moss, plants and pebbles, all generated in code
- `pipeline.js`: lens blur, glass, bloom and colour
- `main.js`: camera, controls and words
- `jar-wide.webp`, `jar-tall.webp`: pictures of the jar, shown until the 3D is started

It uses [three.js](https://threejs.org) 0.160, loaded from jsDelivr.

## Deploy

The site is a Cloudflare Worker that serves static files. Pushing to GitHub does not update it; run:

```
npx wrangler deploy
```
