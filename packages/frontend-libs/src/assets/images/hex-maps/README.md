# Hex maps

The images in these folders are generated, so don't replace them directly.

## Updating the maps

1. Put the original images in a folder called `fox-fall-map-originals`, next to this repo:

   ```
   fox-fall/                                  (this repo)
   fox-fall-map-originals/
     vanilla/
     improved-map-mod-rustard-knight-edit/
   ```

2. From the root of this repo, run:

   ```
   yarn optimize-hex-maps
   ```

3. Commit the changed images.

For each original, this creates:

- a smaller 256-colour PNG, used when zoomed in
- a 512px WebP in `small/`, used when zoomed out

Always start from the originals. Running it on images from this repo makes them lose quality each time.

## Adding, renaming or removing a hex

- Update `index.ts` and `small/index.ts` for each map.
- File names must match the imports exactly, including capital letters. Windows won't notice a mismatch, but Linux builds will fail.
- The command never deletes anything, so delete the images of removed hexes yourself, both here and in the originals folder.
