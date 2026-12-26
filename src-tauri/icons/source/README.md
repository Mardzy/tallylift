# App icon sources

The mark is a tally of five whose strike rises. Edit the SVGs here, then regenerate every size from the repo root:

```sh
pnpm tauri icon src-tauri/icons/source/manifest.json
python3 src-tauri/icons/source/legacy.py   # Android 7 icons, with their own padding (needs Pillow)
rm -rf src-tauri/icons/ios                 # there is no iOS app
```

`android-foreground.svg` is also the themed (monochrome) layer; keep the mark inside the 66-unit safe circle of its
108-unit canvas.
