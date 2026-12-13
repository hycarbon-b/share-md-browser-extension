# Privacy Policy — share-md browser extension

**Last updated: December 13, 2026**

This policy covers the share-md browser extension, including its Markdown download and Share-MD import features. The extension processes conversation data to perform exports. It does not sell conversation data or use it for advertising or cross-site tracking.

## What the extension accesses

- **Conversation data.** Depending on the AI service and export settings, the extension uses conversation text, code, titles, timestamps, conversation IDs and URLs, and references to images or other content. It uses this data to identify the conversation, retrieve messages, and format the export.
- **AI service sessions.** The extension uses your existing signed-in session to request conversation data from ChatGPT, Gemini, Claude, DeepSeek, or Grok. When needed to make those requests, it uses service-specific session values only with the relevant AI service. Gemini's request credentials are kept in the browser’s memory-backed extension storage (`chrome.storage.session`) when available and may fall back to extension-local storage on disk. These credentials are not synced across devices or sent to Share-MD.
- **Browser-local settings and records.** The extension stores preferences, export history and progress, and temporary snapshots locally. If you enable scheduled exports, it also stores the conversation identifiers and activity or download records needed to run the schedule and avoid repeated downloads. Optional recovery can retain snapshots of page content. Disabling recovery does not remove other export caches or records.

## Where data goes

### Export to Markdown

The extension creates the Markdown file in your browser and saves it through the browser's download manager. This action does not upload the file to Share-MD. The AI service still receives the requests needed to retrieve the conversation. If an export retains remote image URLs, opening it in another application may cause that application to request those images from their hosts. Preview or PDF tools, where available, may also request images directly from their hosts when images are enabled.

### Export to Share-MD (Chrome and Edge)

1. When you choose **Export to Share-MD**, the extension stages a Markdown draft and proposed filename in extension-local storage and opens a Share-MD folder picker. The authorized picker tab can read the proposed filename before you confirm. The Share-MD site checks your session and fetches the workspace and folder information needed for the picker.
2. When you confirm, the picker retrieves the Markdown and sends it, with the chosen file path, to Share-MD over HTTPS in the production build. The service uses your Share-MD session and workspace permissions to create the file. The import does not send AI service credentials or raw provider responses.
3. Share-MD stores the new file in the selected workspace using its Cloudflare-hosted service. Who can access the file depends on that workspace's permissions and any sharing or publishing you enable. If you need to sign in, Share-MD handles account authentication through GitHub; the extension does not collect your GitHub credentials, and the import does not send the Markdown to GitHub.

## Retention and deletion

- **Import drafts:** The Share-MD picker can retrieve a staged draft for up to 20 minutes. The extension attempts to delete it after a successful import, cancellation, or picker-tab closure. Expired drafts cannot be retrieved; physical cleanup can happen later if the browser is closed or cleanup fails.
- **Local caches and recovery:** Temporary export and preview snapshots generally expire after one hour. Optional recovery is off by default and normally keeps drafts for seven days from the last save; you can choose a different period or retain them until you delete them. Clearing export history does not clear all caches, schedule records, or recovery drafts. Use the recovery controls to delete recovery drafts, or uninstall the extension to remove its browser-managed storage.
- **Downloaded and imported files:** Uninstalling the extension does not delete these copies. Delete downloaded files from your device and imported files from their Share-MD workspace separately.

## Permissions

| Permission | Purpose |
| --- | --- |
| Site access for supported AI services | Detect supported conversation pages, display the floating export button, and retrieve the conversation you export or include in an enabled schedule. |
| `activeTab` | Access the current tab when you initiate an export. |
| `downloads` | Save exports to your device and track download results. |
| `storage` | Store preferences, export state, temporary snapshots, and optional recovery data in the browser. |
| `alarms` | Run enabled schedules and clean up temporary records. |
| Optional `unlimitedStorage` on Chrome and Edge | Expand local recovery storage only if you enable it and grant the permission. |

## Chrome Web Store Limited Use

Our use of data obtained through the extension adheres to the [Chrome Web Store Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use).

## Contact

For general privacy questions, contact the maintainers through [Share-MD Issues](https://github.com/hycarbon-b/share-md/issues). Do not post conversations, credentials, or other personal information in public issues. This policy will be updated if the extension's data practices change.
