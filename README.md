# Storey

A landing page for an architecture studio. It is one ride down a building, nine storeys from the roof to the street: the first screen, a storm of pictures, the houses, the evening, a plan you can walk, the house from inside, the lamps, the studio and the booking screen. Every scene turns into the next one, so there are no hard cuts between them.

## Run it

```bash
npm install
npm run dev       # local address with live reload
npm run build     # finished site in dist/
npm run preview   # look at the finished site
```

**Vercel:** import this repository and press Deploy. Vercel recognises Vite by itself. If it asks, the build command is `npm run build` and the output folder is `dist`.

## Before you go live

Everything below is made up and needs your own details.

| What | Where |
| --- | --- |
| Studio name | `index.html`, search for "Storey". The six towers at the end are the letters of the name, also in `index.html` |
| Logo | the `mark` drawing in `index.html`, `public/icon.svg` and `public/icon-180.png` |
| Email | `hello@storey.example` in `index.html` and in `src/page/visit.js` |
| Houses: names, words, figures, photographs | the list at the top of `src/page/homes.js`, and the short list at the top of `src/page/visit.js` |
| Months it takes, by number of bedrooms | keep these in step: the chart (`DATA` in `src/page/hero.js`), the three steps in `index.html`, the houses in `src/page/homes.js`, `TIME` and `EXT` in `src/page/visit.js`, Gable's answer in `KNOW` in `src/page/studio.js` |
| What Gable answers about time, price and permits | `KNOW` in `src/page/studio.js` |
| Steps, promises and all other text | `index.html` |
| Page title and preview picture | `index.html` and `public/social.jpg`. Put your full web address in front of `social.jpg` in `index.html`: WhatsApp and others only show the picture then |

The photographs show real buildings by other architects. They are there to show the layout. Replace them with your own work before you present the houses as yours. The last line of the page says that this is a demo: take it out when it no longer is.

The booking screen writes a letter and opens it in the visitor's mail app. It does not send or store anything. To receive requests directly, connect the `.send` button in `src/page/visit.js` to a form service or your own server.

## Change things

**Change a house.** Put the originals in a folder and run `python3 tools/photos.py that-folder` (needs Pillow). It writes the three sizes the page uses. Then change the entry in `src/page/homes.js`. `fx` and `fy` say which part of the picture stays in view when it is cropped.

**Change the order or the length of a scene.** Each section in `index.html` is one scene. Its height is at the top of its style file in `src/page/css/`. What happens at which point of the scroll is in the script of the same name.

**Colours and type.** At the top of `src/page/css/base.css`.

## How it is put together

| Scene | Files | What it does |
| --- | --- | --- |
| Navbar | `nav.js`, `nav.css` | a menu button that grows into a small street, one building per scene, with a sun crossing behind the roofs. On phones it opens as a tower with a lift |
| First screen | `hero.js`, `hero.css` | the house builds itself, then the day passes over it. Drag it to move the sun |
| Storm | `storm.js` | the pictures come loose and fly past |
| Houses | `homes.js`, `houses.css` | five houses that change storey by storey and open like a doll's house |
| Evening | `evening.js`, `evening.css` | night falls over the last house |
| Plan | `plot.js`, `plot.css`, `sheet.js` | the moon opens into a full-size plan on a floating plot with people walking the rooms; its dining table grows into the next drawing sheet |
| Inside | `inside.js`, `inside.css`, `src/stage/` | one 3D house shown as drawing, home, power map and night watch |
| Light | `light.js`, `light.css` | six lamps to pull, dim and hang |
| Studio | `studio.js`, `desk.js`, `studio.css` | Gable at his desk through a round lens, then his crew at work |
| Booking | `visit.js`, `visit.css`, `plane.js` | the plan flies in as a paper plane; a folded panel opens and answers while you choose; the house you opened last is already picked |
| Street | `foot.js`, `foot.css` | the end of the ride |

The files are in `src/page/` and `src/page/css/`. `main.js` starts everything and holds the single animation loop; `lib.js` has the small helpers all scenes use.

Built with [Vite](https://vite.dev), [three.js](https://threejs.org) and [Lenis](https://lenis.dev).

People who ask their device for less motion get still views. Browsers without WebGL get pictures in place of the 3D house and the storm. Everything can be used from the keyboard.

### The pictures

The house on the first screen, the plot, the lamps, Gable and his crew were modelled for this page. The scripts are in `tools/blender/` and run with Blender's Python module (`pip install bpy numpy scipy numba shapely pillow xatlas pyoidn fonttools brotli`). Each one explains its options in its first lines. `tools/pictures/` turns the renders in `tools/blender/out/` into the files in `public/`.

To see the 3D house on its own, run `npm run dev` and open `/tools/stage.html`. In the browser console, `draw({ hour: 21, open: 1 })` shows it at any setting. That page is not part of the built site.

### Files from the first version

The site that came before this page is still in the folder, but nothing uses it: `src/main.js`, `src/director.js`, `src/plan.js`, `src/carve.js`, `src/cord.js`, `src/text.js`, `src/css/`, `src/data/`, `src/sections/`, `src/assets/`, `src/stage/cards.js`, `src/stage/cast.js`, `public/film/` and `public/icon.png`. You can delete them. The old version stays in the Git history.

## Credits

Models, mascot, crew and lamps: made for this project.
Typefaces: [Azeret Mono](https://github.com/displaay/Azeret), [Poppins](https://github.com/itfoundry/Poppins), [Anybody](https://github.com/etcetera-type-co/Anybody) and [Playfair Display](https://github.com/clauseggers/Playfair-Display), all under the SIL Open Font License. The licence texts are in `src/page/fonts/`.
Photographs: [Unsplash](https://unsplash.com/license), free to use. Each picture can be found at `https://images.unsplash.com/photo-` followed by its number:

| Picture | Number |
| --- | --- |
| Terrace House | `1613977257363-707ba9348227`, `1613977257592-4871e5fcd7c4` |
| Gum Tree House | `1600607688969-a5bfcd646154`, `1600585154526-990dced4db0d`, `1600607687939-ce8a6c25118c`, `1600585152220-90363fe7e115`, `1600607687920-4e2a09cf159d`, `1600607688066-890987f18a86` |
| Court House | `1613553507747-5f8d62ad5904`, `1613553474179-e1eda3ea5734` |
| Ribbon House | `1580587771525-78b9dba3b914` |
| Screen House, day and night | `1600566753190-17f0baa2a6c3`, `1600566753376-12c8ab7fb75b`, `1600573472592-401b489a3cdc`, `1600573472556-e636c2acda88`, `1600573472550-8090b5e0745e`, `1600573472591-ee6b68d14c68` |
| Storm: cabin, curve, arches, fins, ribs | `1518780664697-55e3ad937233`, `1518005020951-eccb494ad742`, `1524230572899-a752b3835840`, `1488972685288-c3fd157d7c7a`, `1496564203457-11bb12075d90` |
| Storm: clay wall, red sofa, cottage, aerial, palms | `1486718448742-163732cd1544`, `1567016432779-094069958ea5`, `1480074568708-e7b720bb3f09`, `1512699355324-f07e3106dae5`, `1512917774080-9991f1c4c750` |
| Storm: soffit, snow, tea room, white corner | `1613490493576-7fde63acd811`, `1513584684374-8bab748fbf90`, `1512972972907-6d71529c5e92`, `1628012209120-d9db7abf7eab` |
| First screen: drawing, frame, carpenter, front door, hands, building site | `1503387762-592deb58ef4e`, `1587582423116-ec07293f0395`, `1589939705384-5185137a7f0f`, `1628744448840-55bdb2497bd4`, `1603796846097-bee99e4a601f`, `1541888946425-d81bb19240f5` |
| Clouds and skies | `1595865749889-b37a43c4eba4`, `1499346030926-9a72daac6c63`, `1536514498073-50e69d39c6cf`, `1513002749550-c59d786b8e6c` |
