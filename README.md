# Timeline Component

## Overview

This project implements a compact, space-efficient horizontal timeline component. Timeline items are arranged into horizontal lanes so that non-overlapping events share the same lane, saving vertical space. The component is interactive, allowing users to:

- Zoom in/out of the timeline.
- Drag and drop items to change start and end dates.
- Resize items from either edge.
- Rename items inline.

## What I Like About My Implementation

- **Compact lane assignment**: Items are placed in the earliest available lane without overlap, keeping the layout minimal.
- **Clear structure**: Separated pure data utilities (`normalizeItems`, `assignLanes`, `hook`) from UI rendering logic.
- **Interactivity**: Drag & drop and inline renaming make the timeline feel dynamic.
- **Zoom support**: Users can change the scale without losing their place.
- **Label handling**: Event names are ellipsized and shown in tooltips when truncated.
- It was a great learning experience as I have never done this component before

## What I Would Change If I Did It Again

- Improve accessibility (keyboard navigation, ARIA attributes).
- Extract drag/resize logic into a reusable hook for cleaner separation of concerns.
- Add virtualization for very large datasets.
- Allow custom theming with CSS variables or a theme provider.
- Maybe using typescript instead of JS in this project would have turned out better

## Design Decisions

- **Lane assignment**: Implemented a greedy earliest-fit algorithm. Two items can share a lane only if the previous item ends strictly before the next one starts.
- **Date handling**: Parsed all dates in UTC to avoid local timezone offsets causing shifts.
- **Zooming**: Used a `pixelsPerDay` state and recomputed positions dynamically.
- **Inspiration**: Looked at GitHub’s project timelines and Gantt charts for reference, react-vertical-timeline-component was a reference as well and so was react-calendar-timeline, but implemented the rendering logic manually for full control.
- **Styling**: Chose a clean, neutral style with subtle grid lines for readability.

## How I Would Test With More Time

1. **Unit tests**:
   - `normalizeItems` should correctly parse and validate dates.
   - `assignLanes` should produce correct lane assignments for overlapping/non-overlapping scenarios.
2. **Integration tests**:
   - Dragging an item updates start/end correctly.
   - Resizing respects constraints (end >= start, no negative widths).
   - Zoom controls change the visible scale.
3. **Visual regression tests**:
   - Screenshot-based testing to catch unexpected layout shifts.
4. **Accessibility tests**:
   - Check keyboard interaction and screen reader output.

## Running the Project

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm start
   ```
3. The sample data in `src/timelineItems.js` will be rendered automatically.

## File Structure

```
src/
  index.js          # Entry point
  timelineItems.js  # Sample data
  helpers/
   normalizeItems.js # Data parsing and validation
   assignLanes.js    # Lane assignment logic
   constants.js     # Constants
  components/
   index.jsx      # Main timeline component
   index.css      # Styling
  hooks/
   useZoom       #handle zoom and prevent browser zoom on timeline component
```

## Possible Enhancements

- Group items by category and color-code them.
- Persist edits (rename, move, resize) to a backend or local storage.
