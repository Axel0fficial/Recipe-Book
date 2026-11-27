# Recipe Book

An Expo React Native recipe notebook. The app keeps recipes and shopping-list state on the device.

## Start

```powershell
npm install
npx expo install --fix
npm start
```

Open the project in Expo Go for the basic JavaScript workflow, or create a development build for native testing. Photo picking uses `expo-image-picker`.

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

Recipe photos are stored as local device URIs. They are not backed up or synchronized to another device yet.
