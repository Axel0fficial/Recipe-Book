# Recipe Book

An Expo React Native recipe notebook. Private recipes and shopping-list state stay on each device. Recipes marked public can be synchronized to a small HTTP server on your local network so another device can browse and download them.

## Start the app

```powershell
npm install
npx expo install --fix
npm start
```

Open the project in Expo Go for the JavaScript workflow, or create an APK with EAS for native testing. Local network library access over `http://` is enabled for Android through a small local Expo config plugin; rebuild the APK after changing this native setting.

## Run the local recipe server

Start the server on the PC that will host the shared library:

```powershell
npm run server
```

The server listens on port `4173` and saves uploaded public recipes in `server/data/recipes.json`. Find the PC's IPv4 address with `ipconfig`, then enter `http://<PC-IP>:4173` in the app's **Library** tab. For example: `http://192.168.1.20:4173`. Keep the PC and phones on the same Wi-Fi/LAN. If Windows Firewall prompts you, allow Node.js on your private network; if it does not, add an inbound TCP rule for port `4173`.

In the recipe editor, leave **Private on this device** selected to keep the recipe local. Turn on **Public on your LAN** and save, or use **Sync my public recipes** in Library, to upload it. Making a recipe private or deleting it removes it from the shared server the next time the app can reach the server. Other devices can browse and download public recipes. Downloads become private local copies.

This server has no accounts or access control. Anyone who can reach the server on the LAN can browse, publish, update, or delete public recipes. Use it only on a trusted private network and do not expose port `4173` to the internet. The server is a shared library, not a backup for private recipes. Photos newly selected in the app are stored in a portable format and can be shared; older device-only photo paths are omitted from uploads.

## Build an Android APK with EAS

```powershell
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

The `preview` profile in `eas.json` builds an installable APK. The `production` profile builds an Android App Bundle for store distribution.

## Ingredient entry

Enter one ingredient per line. Amounts written at the start of a line (for example `200 g tomatoes`, `1 1/2 cups flour`, or `2 eggs`) can be scaled and combined when units and names match. Plain text ingredient lines are also accepted and remain in the list without a calculated amount.

## Current feature set

- Create, edit, and delete recipes with ingredients, steps, notes, serving count, and optional dish photos.
- Search recipe names, categories, ingredients, steps, and notes; filter the list by a built-in or custom category.
- Open a recipe detail page from its card, adjust servings there, and start cooking or edit the recipe.
- Switch between light and dark themes; the selected theme is saved on the device.
- Select recipes and serving counts for a shopping list; matching ingredient names and units are grouped, with recipe sources shown on expand.
- Follow a recipe one step at a time in cooking mode.
- Convert common mass and volume units in the shopping tab.
- Publish public recipes to a PC on the same LAN, browse the shared library, and download recipes to another device.