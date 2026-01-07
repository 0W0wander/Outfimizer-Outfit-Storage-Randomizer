# Outfimizer

A Chrome extension for managing and randomizing your ROBLOX outfits. Save your outfits locally, apply them with one click, and randomize your look with a keyboard shortcut.

## What It Does

- **Randomize Outfits**: Apply a random outfit from your collection with one click or keyboard shortcut (Alt+R)
- **Save Outfits Locally**: Store your outfits in your browser - no external servers, no account linking
- **Batch Save**: Save all your outfits at once instead of one at a time
- **Export/Import**: Back up your saved outfits as JSON files, transfer them between browsers
- **Works Properly**: Correctly applies body colors, scales, and R6/R15 avatar types
- **Quick Access**: Dice button on the avatar page, popup menu from the extension icon

## Installation

1. Download or clone this repository to a folder on your computer
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked" and select the folder containing these files
5. The extension icon should appear in your toolbar

## How to Use

### From the Popup

Click the extension icon in your toolbar to open the popup:

- **Apply Random Outfit**: Picks a random outfit from your Roblox account and applies it
- **Load**: Apply a specific outfit from the dropdown without saving it
- **Save**: Save the currently selected outfit to your local storage
- **Save All**: Save all your outfits at once (useful for backup)

### Saved Outfits

Your saved outfits appear in the popup. For each one you can:

- Click the play button to apply that outfit
- Click X to remove it from your saved list
- Use the export button to download all saved outfits as a JSON file
- Use the import button to load outfits from a JSON file

### On the Avatar Page

When you're on `https://www.roblox.com/my/avatar`:

- A dice button appears for quick randomization
- The page reloads after applying an outfit to show your new look

### Keyboard Shortcut

Press **Alt+R** to randomize your outfit without opening the popup.

## Privacy

- The extension only communicates with Roblox's official APIs
- Your outfit data is stored locally in your browser
- No analytics, no external servers, no data collection
