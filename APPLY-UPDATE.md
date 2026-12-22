# Applying this AEGIS source update on Windows

1. Keep your current `C:\Projects\aegis` folder as a backup before replacing anything.
2. Extract this archive to a new folder, for example `C:\Projects\aegis-update`.
3. Open PowerShell in the extracted `aegis` project folder.
4. Run:

   ```powershell
   npm.cmd run setup
   ```

5. When setup and verification finish, run:

   ```powershell
   npm.cmd start
   ```

6. Open `http://127.0.0.1:4173/`.

The archive intentionally omits `.git`, `node_modules`, `dist`, and generated test artifacts. `npm.cmd run setup` recreates dependencies and the offline build for Windows. Do not delete your backup until you have launched and tested the updated game.
