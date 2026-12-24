# Admin page setup (about 10 minutes)

Use the Google account that owns the orders sheet.

1. In Google Drive, create a folder named "Glove Works Videos".
2. Share **that folder and the orders sheet** with Nate as **Editor**. Sharing is what controls who can use the admin page.
3. Go to https://script.google.com and click **New project**. Do not add this to the sheet's existing script.
4. Paste `Code.gs` over the default file.
5. **+ → HTML**, name it `Admin`, and paste in `Admin.html`.
6. In `Code.gs`, set `SHEET_ID` (the long part of the sheet's address between `/d/` and `/edit`) and `FOLDER_ID` (the end of the folder's address).
7. Next to **Services**, click **+**, choose **Drive API**, and click **Add**.
8. **Deploy → New deployment → Web app**. Set **Execute as: User accessing the web app** and **Who has access: Anyone with Google account**.
9. Open the `/exec` URL, approve the permissions, and bookmark it. Send it to Nate.

Notes
- Each person approves the permissions once. Google warns the app is unverified: **Advanced → Go to (project name)**.
- If Google says it can't open the page, sign in to only one Google account in that browser, or use a private window.
- Videos count against the storage of whoever uploads them.
