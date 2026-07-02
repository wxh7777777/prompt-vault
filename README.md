# Prompt Vault for AI

[中文说明](README.zh-CN.md)

Prompt Vault for AI is a lightweight Microsoft Edge extension for saving reusable prompts and AI-ready reference files. It opens in the browser side panel, so your prompt library stays beside ChatGPT, Claude, Gemini, Copilot, or any other AI web app you use.

The extension is built with Manifest V3 and stores data locally in the browser. No server, account, or external API is required.

## Features

- Save, edit, search, delete, and copy reusable prompts.
- Organize prompts with simple comma-separated tags.
- Add common AI reference files such as Markdown, plain text, PDF, Word documents, CSV, JSON, code files, and logs.
- Copy text-based file contents directly from the side panel.
- Export binary files such as PDF and Word documents back to disk for re-uploading to AI tools.
- Import and export a JSON backup of your prompt and file vault.
- Keep all data in local browser storage and IndexedDB.

## Why this exists

Many AI workflows repeat the same small pieces of context: role prompts, review instructions, formatting rules, project notes, PDFs, specs, and Markdown drafts. Prompt Vault keeps those materials close to the browser without needing a separate notes app or cloud database.

## Installation

This repository is currently set up as an unpacked development extension.

1. Download or clone this repository.
2. Open Microsoft Edge.
3. Go to `edge://extensions/`.
4. Enable `Developer mode`.
5. Click `Load unpacked`.
6. Select the repository folder that contains `manifest.json`.
7. Click the Prompt Vault extension icon in the toolbar to open the side panel.

## Usage

- Click `New Prompt` to add a reusable prompt.
- Click `Add File` to store documents or text files for later AI conversations.
- Use the search box to filter by title, tag, prompt body, or file name.
- Click `Copy` on a prompt or text file to place the content on your clipboard.
- Click `Export` to download a full JSON backup.
- Click `Import` to restore a previous backup.

## Privacy

Prompt Vault does not send your prompts or files to any external service. It uses:

- `chrome.storage.local` for prompt metadata and prompt text.
- IndexedDB for stored file contents.
- `clipboardWrite` only when you click a copy action.
- `unlimitedStorage` so larger local files are less likely to hit browser quota limits.

You are still responsible for deciding what files are safe to keep in your browser profile.

## Project Structure

```text
.
|-- manifest.json        # Extension metadata and permissions
|-- service_worker.js    # Enables opening the side panel from the toolbar icon
|-- sidepanel.html       # Side panel markup
|-- sidepanel.css        # Side panel styling
`-- sidepanel.js         # Prompt/file storage and UI behavior
```

## Development

There is no build step. Edit the files directly, then reload the extension from `edge://extensions/`.

Useful checks:

```powershell
node --check sidepanel.js
node --check service_worker.js
```

## Known Limitations

- Word and PDF files are stored and exported as files, but their content is not parsed for copying.
- Data is local to the browser profile where the extension is installed.
- Sync across devices is not implemented yet.
- The extension is not packaged for the Microsoft Edge Add-ons store yet.

## Roadmap Ideas

- Folder or collection support.
- Better prompt variables and templates.
- Optional cloud sync.
- Drag-and-drop file import.
- Richer file previews for PDF and Word documents.

## Contributing

Issues and pull requests are welcome. Small, focused improvements are easiest to review: bug fixes, accessibility improvements, browser compatibility fixes, or simple workflow improvements.

