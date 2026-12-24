# Connect the form to a Google Sheet (about 5 minutes)

Do this signed in to the Google account that should own the customer list. New-request emails go to that account.

1. Go to https://sheets.new and name the sheet "Glove Works Orders".
2. In the sheet: **Extensions → Apps Script**.
3. Delete what's there, paste in all of `Code.gs`, and click **Save**.
4. Choose `setup` in the function menu at the top, click **Run**, and approve the permissions. Google warns that the app is unverified because it's your own script: **Advanced → Go to (project name)**.
5. **Deploy → New deployment → Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy**.
6. Copy the web app URL (it ends in `/exec`) into `endpoint` in `config.js`.

"Anyone" lets the website add rows. It does not let anyone view the sheet. Keep the sheet's own sharing limited to you and Nate.

After editing the script, use **Deploy → Manage deployments → Edit → New version** so the URL stays the same.
