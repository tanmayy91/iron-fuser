# Running & Verifying AEGIS Locally

1. Install Node.js 22+ (Node.js 24 recommended) and npm.
2. From the project root, install dependencies, build `dist/AEGIS.html` and `dist/Motion Lab.html`, and run verification checks:

   ```sh
   npm run setup
   ```

3. Start the local server (`http://127.0.0.1:4173/` for AEGIS and `http://127.0.0.1:4173/lab` for Motion Lab):

   ```sh
   npm start
   ```

4. After editing files under `src/`, rebuild and run the simulation and release checks:

   ```sh
   npm run build
   npm run check
   npm test
   ```
