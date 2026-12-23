# Storey

A website for an architecture studio. One house stands in the middle of it, and scrolling is one day in that house: it opens floor by floor in the morning, the projects blow in with the leaves in the afternoon, you can move the sun before dinner, and the lamps come down after dark.

The house was planned around a tree, so the page works the same way. Every block of text is cut out of the picture, the way the house is cut round the trunk.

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
| Studio name | `index.html`, search for "Storey". The big 3D letters come from `tools/blender/cast.py` |
| Email, phone, street | `index.html`, contact section. The email is also at the top of `src/sections/contact.js` |
| Projects: names, words, photographs | `src/data/projects.js` |
| Text on each floor and in the studio section | `index.html` |
| Page title and preview picture | `index.html` and `public/social.jpg` |

The photographs show real houses by other architects. They are there to show the layout. Replace them with your own work before you present the projects as yours.

The contact form opens a draft in the visitor's mail app. It does not send or store anything. To receive messages directly, connect the submit handler in `src/sections/contact.js` to a form service or your own server.

## Change things

**Add a project.** Put the originals in a folder and run `python3 tools/photos.py that-folder` (needs Pillow). It writes the three sizes the site uses. Then copy a block in `src/data/projects.js` and change the names. `sign` picks the small plan drawing: `tree`, `sun`, `hill`, `horizon`, `corner`, `round` or `snow`. A project with a `pair` gets the day and night slider.

**Move the site on the map.** The sun is calculated in `src/stage/sky.js`. Change `LAT` to your latitude. The words "41° north" are in `index.html`. The site is written for the northern hemisphere.

**Change the pace.** Each scene has a length in `index.html` (`--len`, in screen heights). What happens at each point of the scroll is in `src/director.js`, one line per moment.

**Colours and type.** At the top of `src/css/main.css`. The page colour by time of day is in `src/main.js` (`DAY`, `WARM`, `DARK`).

## How it is put together

| | |
| --- | --- |
| `src/main.js` | Start-up, scrolling, time of day, the opening |
| `src/director.js` | Scroll position in, camera and scene out |
| `src/plan.js` | The navbar: a floor plan with doors that open and Gable walking through it |
| `src/carve.js` | Cuts the text blocks out of the picture |
| `src/stage/` | The 3D house, its light, the photo cards |
| `src/sections/` | House, work, light, studio, contact, and the pencil line |
| `public/model/` | The house and its baked light, about 1.6 MB together. Phones load smaller pictures |
| `tools/blender/` | Python scripts that model, light and export the house, the mascot film and the lamps |

Built with [Vite](https://vite.dev), [three.js](https://threejs.org), [GSAP](https://gsap.com) and [Lenis](https://lenis.dev).

People who ask their device for less motion get still views that fade from one to the next. Browsers without WebGL get pictures of the model and a plain project list. Everything can be used from the keyboard.

### Rebuilding the house

Only needed if you want to change the building itself. The scripts run with Blender's Python module (`pip install bpy numpy scipy shapely pillow xatlas pyoidn fonttools brotli`), from inside `tools/blender`:

```bash
python atlas.py 2048
python bake.py 2048 36 day && python bake.py 2048 36 day --probes
python bake.py 2048 36 open && python bake.py 2048 36 lamp
python export.py 2048 ../../public/model
python cast.py ../../public/model
```

The lamps and Gable's film, also from `tools/blender` (the film takes about 40 minutes on an ordinary computer and needs `ffmpeg`):

```bash
python lamps.py out/lamps dome && python lamps.py out/lamps cone && python lamps.py out/lamps globe && python grade.py
python film.py 640 16 120 0 120 out/film && sh encode.sh "out/film/%03d.png" 30
```

## Credits

House, mascot and lamps: modelled for this project.
Typefaces: [Anybody](https://github.com/etcetera-type-co/Anybody) and [Onest](https://github.com/simpals/onest), both under the SIL Open Font License. The licence texts are in `src/assets/fonts/`.
Photographs: [Unsplash](https://unsplash.com/license), free to use. Each picture can be found at `https://images.unsplash.com/photo-` followed by its number:

| File | Number |
| --- | --- |
| `euc-dusk` | `1600585154340-be6161a56a0c` |
| `euc-day` | `1600607688969-a5bfcd646154` |
| `euc-tall` | `1600585154526-990dced4db0d` |
| `euc-living` | `1600607687939-ce8a6c25118c` |
| `euc-evening` | `1604014237800-1c9102c219da` |
| `euc-dining` | `1600607687920-4e2a09cf159d` |
| `euc-kitchen` | `1600585152220-90363fe7e115` |
| `euc-bath` | `1600607688066-890987f18a86` |
| `slat-day` | `1600566753190-17f0baa2a6c3` |
| `slat-night` | `1600566753376-12c8ab7fb75b` |
| `slat-pool-day` | `1600573472592-401b489a3cdc` |
| `slat-pool-night` | `1600573472556-e636c2acda88` |
| `slat-stair` | `1600573472550-8090b5e0745e` |
| `slat-bed` | `1600573472591-ee6b68d14c68` |
| `sea-table` | `1537726235470-8504e3beef77` |
| `snow-dusk` | `1513584684374-8bab748fbf90` |
| `court-pool` | `1613553507747-5f8d62ad5904` |
| `court-bed` | `1613553474179-e1eda3ea5734` |
| `round-tea` | `1512972972907-6d71529c5e92` |
| `angle-white` | `1628012209120-d9db7abf7eab` |
| `proc-draft` | `1503387762-592deb58ef4e` |
| `proc-frame` | `1587582423116-ec07293f0395` |
| `proc-lamps` | `1540932239986-30128078f3c5` |
| `seat-window` | `1509644851169-2acc08aa25b5` |
