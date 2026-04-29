# Image Gallery — Qlik Sense Extension

A Qlik Sense visualization extension that displays images from a URL field in a flexible card gallery. Each card shows the image and label on its front face, with optional measure values on the back face revealed by a 3D hover-flip animation. The flip can be disabled, and the image fit (cover / contain / fill / scale-down / none) and focal position are fully configurable.

## Features

- **Dynamic grid**: columns and rows configurable from 1 to 12.
- **Image fit control**: `cover`, `contain`, `fill`, `scale-down`, `none`.
- **Image position**: 9 focal points (center, top, bottom, left, right, and corners) — controls where cropping happens in `cover` mode.
- **Image background**: fill color shown around the image in `contain` / `scale-down` modes.
- **Hover flip toggle**: option to disable the 3D rotation animation.
- **Measure placement**: each measure can be displayed on the **Front Face** or **Back Face**.
- **Container styling**: background color, border, and corner radius.
- **Selection support**: click a card to make a selection on the dimension.

## Installation

### Qlik Sense Desktop
1. Download this repository as a ZIP (`Code → Download ZIP`).
2. Extract it and copy the `image-gallery` folder into:
   ```
   C:\Users\<username>\Documents\Qlik\Sense\Extensions\image-gallery\
   ```
3. Restart Qlik Sense Desktop.

### Qlik Sense Enterprise / Cloud
1. Upload the ZIP via **QMC → Extensions → Import**.
2. The folder name inside the ZIP must match the `.qext` file name (`image-gallery`).

## Usage

1. On a sheet, drag **Custom Objects → Image Gallery** onto the canvas.
2. **First dimension (required)**: the label shown on the card (e.g. person name, product code).
3. **Second dimension (recommended)**: a field that contains the image URL (`http://...` or `https://...`).
4. Optionally add measures and set each measure's `Location` to **Front Face** or **Back Face**.

If no second dimension is provided, a placeholder image is rendered.

## Settings

### Design
| Setting | Description | Default |
|---|---|---|
| Columns per row | Number of cards per row (1–12) | 4 |
| Rows per view | Number of visible rows (1–12) | 3 |
| Image Fit | `cover`, `contain`, `fill`, `scale-down`, `none` | cover |
| Image Position | Focal point of the image (9 options) | center |
| Image Background | Background color for `contain` / `scale-down` modes | #2b2b2b |
| Enable Hover Flip | Enables the 3D flip animation on hover | on |

### Container Styles
| Setting | Description |
|---|---|
| Background Color | Background color of the object container |
| Enable Border | Toggle the border on/off |
| Border Color | Border color |
| Border Width | Border thickness in px |
| Border Radius | Corner radius in px |

## Development Notes

- Plain JavaScript + jQuery + CSS, no build step.
- Content and grid each have their own signature-based cache; only the parts that actually change are re-rendered.
- `applyStyles()` is re-invoked after every content rebuild so image-fit and flip settings persist across selections.

## Author

**f.arslan**

## License

MIT — see [LICENSE](LICENSE).
