# Admin setup

Use the Google account that owns the orders sheet. Keep this in its own Apps Script project.

1. In Google Drive, create a folder named "Glove Works Videos".
2. At https://script.google.com, create a project and paste in `Code.gs`.
3. Set `SHEET_ID` and `FOLDER_ID` in the code (from the sheet's and folder's addresses).
4. Next to **Services**, add **Drive API**.
5. **Project Settings (gear) → Script properties → Add**: property `ADMIN_PASSWORD`, value a password of 12 or more characters.
6. In the editor, choose `setup` in the function menu, click **Run**, and approve the permissions.
7. **Deploy → New deployment → Web app**. **Execute as: Me**. **Who has access: Anyone**.
8. Put the `/exec` URL in `adminUrl` in `config.js`, then open `admin.html` on the site.

Updating an existing deployment: **Deploy → Manage deployments → pencil icon**, set **Version: New version**
and the two settings above, then **Deploy**. The URL stays the same.

Notes
- Anyone with the password can see customer names and phone numbers. Change it in Script properties if it gets out.
- Videos are stored in the owner's Drive and count against that account's storage.
- Watching a video that hasn't been shared needs Google access to the folder.
