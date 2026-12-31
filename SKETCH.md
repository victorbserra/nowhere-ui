# From sketch to implementation

Choose **New sketch** to begin with one heading or try **Connections** to see a two-screen flow. Select a group to insert inside it or select a leaf to insert after it. Drag a block above another block to reorder it. **Move into group**, **Move out of group** and the arrow buttons also work without dragging. The Composer validates edits before applying them.

Press **Ctrl+K** or **Cmd+K** in the sketch to insert a component, navigate to a screen, create one or open the brief. Set a button or link destination with **Go to screen**. A # destination is a placeholder. Open **Preview** to follow the links in the generated application.

Free pages support visual composition. Dashboards can be converted to free pages with **Separate dashboard blocks**. Other structures have shared data and keep their existing controls in **Preview**.

## Color

**Color harmony** rotates a base hue in OKLCH. The seven choices use a single hue, adjacent hues, opposite hues, split complements, a triangle, a rectangle or a square. The Composer reduces chroma for display. Grayscale seeds produce neutral palettes. The primary may be darkened to keep links readable.

Choose a diagram, then drag a handle on the color wheel or enter a HEX value. Arrow keys move the hue by one degree, or fifteen with Shift. Change chroma and lightness separately. **Shuffle palette** keeps the selected harmony. Select any swatch to use it as the base and compare the light and dark previews. Changes update the project immediately. Restore the previous palette while the panel is open, or use Undo. **Preview** → **Design system** exports or imports the design separately. The theme travels in nowhere.json. Custom edits to individual colors take precedence over a preset.

## Navigation

Use **Navigation** to select the menu position and its active and hover effects. Switch to **Wide preview** to inspect desktop navigation when the side controls would leave only enough width for the mobile menu. Motion effects respect reduced-motion preferences.

## Handoff

Use **Screen code** to jump to the generated React file. **Where to edit** in the AI tab links to the files in the current project. The code viewer supports filename search and copying. Edit the source in your own editor after download.

Fill out **Behavior** for each screen. Screen notes under `screens[id].brief` describe intent, permissions and acceptance checks. They do not connect a server or enforce access.

- **Brief for AI** lets you review and copy the screen tree, routes, theme, data field names and unresolved questions. Review the text, URLs and visible sample data first.
- **Download project** includes code, any supplied CSV files, nowhere.json, AI-BRIEF.md and NEXT-STEPS.md. Share only files intended for the recipient.
- Ask the assistant to return an updated nowhere.json as well as implementation changes. **Open a nowhere.json** validates the file and starts a separate project. Open **Sketch** to continue. The editor does not reverse engineer handwritten source code or recover CSV records from the specification.

Drafts are local to one browser and origin. Download a project before clearing storage or switching devices. If the browser refuses a save, the last successful version remains intact.
