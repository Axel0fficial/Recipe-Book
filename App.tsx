import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Alert, Image, KeyboardAvoidingView, Platform, Pressable, SafeAreaView,
  ScrollView, StyleSheet, Text, TextInput, View
} from 'react-native';
import { convertMeasurement, emptyRecipe, parseIngredientLine, Recipe, scaleAmount, ShoppingEntry, splitLines } from './src/recipeTypes';
import { browsePublicRecipes, checkRecipeServer, publishRecipe, unpublishRecipe } from './src/recipeNetwork';

type Tab = 'recipes' | 'shopping' | 'cook' | 'library';
const STORAGE_KEY = 'recipe-book-v1';
const DEFAULT_CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snack', 'Drinks', 'Other'];
const lightPalette = { ink: '#18342B', muted: '#6F8178', green: '#39745A', pale: '#F3F5EF', white: '#FFFFFF', line: '#E2E8DF', secondary: '#EAF0E9', danger: '#B65E50' };
const darkPalette = { ink: '#EEF4EF', muted: '#A7B7AC', green: '#79C69A', pale: '#101813', white: '#1A251E', line: '#34453A', secondary: '#26352B', danger: '#F09889' };
type Palette = typeof lightPalette;
type AppStyles = ReturnType<typeof makeStyles>;

function makeStyles(palette: Palette) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: palette.pale }, flex: { flex: 1 }, topbar: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, brand: { fontSize: 27, fontWeight: '800', color: palette.ink, letterSpacing: -0.8 }, brandMark: { fontSize: 32, color: palette.green }, eyebrow: { color: palette.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.7, marginBottom: 4 }, tabs: { flexDirection: 'row', paddingHorizontal: 18, gap: 8, paddingBottom: 12 }, tab: { flex: 1, paddingVertical: 11, alignItems: 'center', borderRadius: 20 }, activeTab: { backgroundColor: palette.ink }, tabText: { color: palette.muted, fontWeight: '700', fontSize: 12 }, activeTabText: { color: palette.pale }, content: { padding: 20, paddingBottom: 48 }, sectionTitle: { color: palette.ink, fontSize: 26, fontWeight: '800', letterSpacing: -0.5, marginBottom: 18 }, headline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, addButton: { width: 48, height: 48, borderRadius: 16, backgroundColor: palette.green, alignItems: 'center', justifyContent: 'center' }, addButtonText: { fontSize: 28, lineHeight: 30, color: palette.pale }, empty: { backgroundColor: palette.white, borderRadius: 24, padding: 24, alignItems: 'center', marginTop: 14, borderWidth: 1, borderColor: palette.line }, emptyIcon: { fontSize: 36, color: palette.green, marginBottom: 10 }, emptyTitle: { color: palette.ink, fontWeight: '800', fontSize: 18, textAlign: 'center', marginBottom: 8 }, body: { color: palette.muted, fontSize: 14, lineHeight: 21, textAlign: 'center', marginBottom: 18 }, button: { backgroundColor: palette.green, paddingHorizontal: 17, paddingVertical: 13, borderRadius: 13, alignItems: 'center', justifyContent: 'center', minHeight: 46 }, buttonText: { color: palette.pale, fontWeight: '800', fontSize: 14 }, secondaryButton: { backgroundColor: palette.secondary }, secondaryButtonText: { color: palette.ink }, recipeCard: { backgroundColor: palette.white, borderRadius: 19, marginBottom: 14, overflow: 'hidden', borderWidth: 1, borderColor: palette.line }, imagePlaceholder: { height: 96, backgroundColor: palette.secondary, alignItems: 'center', justifyContent: 'center' }, placeholderIcon: { color: palette.green, fontSize: 32 }, cardImage: { height: 150, width: '100%' }, cardBody: { padding: 16 }, recipeCategory: { color: palette.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 5 }, recipeTitle: { fontSize: 18, fontWeight: '800', color: palette.ink, marginBottom: 4 }, hint: { color: palette.muted, fontSize: 12 }, searchBox: { minHeight: 50, flexDirection: 'row', alignItems: 'center', backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, borderRadius: 14, paddingHorizontal: 14, marginTop: 4, marginBottom: 12 }, searchIcon: { color: palette.muted, fontSize: 13, fontWeight: '700', marginRight: 8 }, searchInput: { flex: 1, color: palette.ink, fontSize: 14, paddingVertical: 12 }, clearSearch: { color: palette.green, fontSize: 13, fontWeight: '800', paddingLeft: 8 }, categoryChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }, categoryFilterRow: { gap: 8, paddingBottom: 14 }, categoryChip: { borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8, backgroundColor: palette.secondary, borderWidth: 1, borderColor: 'transparent' }, categoryChipActive: { backgroundColor: palette.ink, borderColor: palette.ink }, categoryChipText: { color: palette.ink, fontSize: 12, fontWeight: '700' }, categoryChipTextActive: { color: palette.pale }, cardActions: { flexDirection: 'row', gap: 22, marginTop: 16 }, action: { color: palette.green, fontWeight: '800', fontSize: 13 }, delete: { color: palette.danger, fontWeight: '700', fontSize: 12 }, field: { marginBottom: 18 }, label: { color: palette.muted, fontSize: 10, letterSpacing: 1.2, fontWeight: '800', marginBottom: 8 }, input: { minHeight: 48, borderWidth: 1, borderColor: palette.line, borderRadius: 13, backgroundColor: palette.white, paddingHorizontal: 14, color: palette.ink, fontSize: 15 }, converter: { backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, borderRadius: 18, padding: 16, gap: 10, marginBottom: 10 }, converterRow: { flexDirection: 'row', alignItems: 'center', gap: 6 }, converterInput: { flex: 1 }, converterUnit: { flex: 1.2 }, toText: { color: palette.muted, fontSize: 12 }, conversionResult: { color: palette.green, fontWeight: '800', fontSize: 16 }, multiline: { minHeight: 120, paddingTop: 13, lineHeight: 21 }, servings: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, borderRadius: 13, marginBottom: 18 }, servingsInput: { borderWidth: 1, borderColor: palette.line, borderRadius: 10, width: 64, height: 44, textAlign: 'center', color: palette.ink, fontSize: 18, fontWeight: '800' }, buttonRow: { flexDirection: 'row', gap: 10, marginVertical: 16 }, photoRow: { marginBottom: 12 }, photo: { height: 82, width: 82, borderRadius: 12, marginRight: 8 }, planner: { backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, borderRadius: 18, padding: 16, marginVertical: 14, gap: 10 }, pickRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: palette.line }, checkbox: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' }, checkedBox: { backgroundColor: palette.green, borderColor: palette.green }, checkmark: { color: palette.pale, fontSize: 14, fontWeight: '800' }, pickName: { color: palette.ink, fontWeight: '700', flex: 1 }, scaleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }, stepper: { flexDirection: 'row', alignItems: 'center', gap: 15, backgroundColor: palette.secondary, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 }, stepperText: { color: palette.green, fontSize: 20, fontWeight: '800' }, stepperValue: { color: palette.ink, fontWeight: '800' }, listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 14 }, shoppingGroup: { backgroundColor: palette.white, borderRadius: 14, marginTop: 9, borderWidth: 1, borderColor: palette.line, overflow: 'hidden' }, shoppingRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 }, shoppingText: { flex: 1 }, shoppingName: { color: palette.ink, fontWeight: '700', fontSize: 15, textTransform: 'capitalize' }, struck: { textDecorationLine: 'line-through', color: palette.muted }, expand: { fontSize: 22, color: palette.green, paddingHorizontal: 5 }, sourceList: { borderTopWidth: 1, borderColor: palette.line, padding: 12, paddingLeft: 49, gap: 5 }, source: { color: palette.muted, fontSize: 12 }, cookCard: { backgroundColor: palette.white, borderRadius: 22, padding: 20, borderWidth: 1, borderColor: palette.line }, cookName: { color: palette.ink, fontSize: 22, fontWeight: '800', marginBottom: 6 }, cookMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, progressTrack: { height: 6, backgroundColor: palette.secondary, borderRadius: 4, marginVertical: 18 }, progress: { height: 6, backgroundColor: palette.green, borderRadius: 4 }, stepText: { color: palette.ink, fontSize: 23, lineHeight: 34, fontWeight: '600', minHeight: 150, marginVertical: 12 }, ingredientLine: { color: palette.ink, fontSize: 14, lineHeight: 24 }, themeToggle: { backgroundColor: palette.secondary, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 14 }, themeToggleText: { color: palette.ink, fontWeight: '800', fontSize: 12 }, detailBack: { marginBottom: 12 }, detailPhoto: { width: 260, height: 190, borderRadius: 16, marginRight: 10 }, detailSection: { color: palette.ink, fontWeight: '800', fontSize: 16, marginTop: 22, marginBottom: 8 }, detailStep: { color: palette.ink, fontSize: 15, lineHeight: 23, marginBottom: 10 }, detailIngredient: { color: palette.ink, fontSize: 14, lineHeight: 23 }, detailNotes: { color: palette.muted, fontSize: 14, lineHeight: 22 }, detailButtons: { flexDirection: 'row', gap: 10, marginTop: 14 }, loading: { margin: 24, color: palette.ink }, shareSetting: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1, borderColor: palette.line, borderRadius: 14, backgroundColor: palette.white, marginBottom: 18 }, shareTextWrap: { flex: 1 }
  });
}

const lightStyles = makeStyles(lightPalette);
const ThemeContext = createContext<{ palette: Palette; styles: AppStyles }>({ palette: lightPalette, styles: lightStyles });

function Button({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) {
  const { styles } = useContext(ThemeContext);
  return <Pressable onPress={onPress} style={[styles.button, secondary && styles.secondaryButton]}><Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{title}</Text></Pressable>;
}

function Field({ label, value, onChangeText, placeholder, multiline = false, keyboardType }: {
  label: string; value: string; onChangeText: (text: string) => void; placeholder: string; multiline?: boolean; keyboardType?: 'default' | 'numeric';
}) {
  const { palette, styles } = useContext(ThemeContext);
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={palette.muted} multiline={multiline} keyboardType={keyboardType} textAlignVertical={multiline ? 'top' : 'center'} style={[styles.input, multiline && styles.multiline]} /></View>;
}

function RecipeDetail({ recipe, servings, setServings, onBack, onEdit, onCook, onDelete }: {
  recipe: Recipe; servings: number; setServings: (value: number) => void; onBack: () => void;
  onEdit: () => void; onCook: () => void; onDelete: () => void;
}) {
  const { styles } = useContext(ThemeContext);
  return <ScrollView contentContainerStyle={styles.content}>
    <Button title="Back to recipes" onPress={onBack} secondary />
    {recipe.photos.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 16 }}>{recipe.photos.map((uri, index) => <Image key={`${uri}-${index}`} source={{ uri }} style={styles.detailPhoto} />)}</ScrollView>}
    <Text style={[styles.recipeCategory, { marginTop: 20 }]}>{recipe.category || 'Other'}</Text>
    <Text style={styles.sectionTitle}>{recipe.title}</Text>
    <View style={styles.servings}><View><Text style={styles.label}>SERVINGS</Text><Text style={styles.hint}>Ingredient amounts update with servings.</Text></View><View style={styles.stepper}><Pressable onPress={() => setServings(Math.max(1, servings - 1))}><Text style={styles.stepperText}>-</Text></Pressable><Text style={styles.stepperValue}>{servings}</Text><Pressable onPress={() => setServings(servings + 1)}><Text style={styles.stepperText}>+</Text></Pressable></View></View>
    <View style={styles.detailButtons}><Button title="Start cooking" onPress={onCook} /><Button title="Edit" onPress={onEdit} secondary /></View>
    <Text style={styles.detailSection}>Ingredients</Text>
    {splitLines(recipe.ingredientsText).length ? splitLines(recipe.ingredientsText).map((line, index) => { const ingredient = parseIngredientLine(line); const amount = scaleAmount(ingredient.amount, recipe.servings, servings); const text = amount === null ? line : `${Number(amount.toFixed(2))}${ingredient.unit ? ` ${ingredient.unit}` : ''} ${ingredient.name}`; return <Text key={`${index}-${line}`} style={styles.detailIngredient}>•  {text}</Text>; }) : <Text style={styles.detailNotes}>No ingredients added yet.</Text>}
    <Text style={styles.detailSection}>Process</Text>
    {splitLines(recipe.stepsText).length ? splitLines(recipe.stepsText).map((step, index) => <Text key={`${index}-${step}`} style={styles.detailStep}>{index + 1}.  {step}</Text>) : <Text style={styles.detailNotes}>No steps added yet.</Text>}
    {recipe.notes ? <><Text style={styles.detailSection}>Additional notes</Text><Text style={styles.detailNotes}>{recipe.notes}</Text></> : null}
    <Pressable onPress={onDelete} style={{ alignSelf: 'flex-start', marginTop: 24 }}><Text style={styles.delete}>Delete recipe</Text></Pressable>
  </ScrollView>;
}

function RecipeCard({ recipe, onOpen, onEdit, onCook, onDelete }: {
  recipe: Recipe; onOpen: () => void; onEdit: () => void; onCook: () => void; onDelete: () => void;
}) {
  const { styles } = useContext(ThemeContext);
  return <View style={styles.recipeCard}>
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Open ${recipe.title}`}>
      {recipe.photos[0] ? <Image source={{ uri: recipe.photos[0] }} style={styles.cardImage} /> : <View style={styles.imagePlaceholder}><Text style={styles.placeholderIcon}>+</Text></View>}
      <View style={styles.cardBody}><Text style={styles.recipeCategory}>{recipe.category || 'Other'}</Text><Text style={styles.recipeTitle}>{recipe.title}</Text><Text style={styles.hint}>{recipe.servings} servings · {splitLines(recipe.ingredientsText).length} ingredients</Text></View>
    </Pressable>
    <View style={[styles.cardBody, { paddingTop: 0 }]}><View style={styles.cardActions}><Pressable onPress={onEdit}><Text style={styles.action}>Edit</Text></Pressable><Pressable onPress={onCook}><Text style={styles.action}>Cook</Text></Pressable><Pressable onPress={onDelete}><Text style={[styles.action, styles.delete]}>Delete</Text></Pressable></View></View>
  </View>;
}

function createPublicId() {
  return `recipe-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function LibraryScreen({ serverUrl, setServerUrl, recipes, onSync, onDownload, syncing, status }: {
  serverUrl: string; setServerUrl: (value: string) => void; recipes: Recipe[];
  onSync: () => void; onDownload: (recipe: Recipe) => void; syncing: boolean; status: string;
}) {
  const { palette, styles } = useContext(ThemeContext);
  const [remoteRecipes, setRemoteRecipes] = useState<Recipe[]>([]);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState('Enter the address of the PC running the recipe server.');
  const downloadedIds = useMemo(() => new Set(recipes.map(recipe => recipe.downloadedFromServerId).filter(Boolean)), [recipes]);
  const visibleRecipes = remoteRecipes.filter(recipe => {
    const text = `${recipe.title}\n${recipe.category}\n${recipe.ingredientsText}`.toLocaleLowerCase();
    return !query.trim() || text.includes(query.trim().toLocaleLowerCase());
  });
  const refresh = async () => {
    setBusy(true);
    try {
      await checkRecipeServer(serverUrl);
      const found = await browsePublicRecipes(serverUrl);
      setRemoteRecipes(found);
      setConnectionMessage(`Connected. ${found.length} public recipe${found.length === 1 ? '' : 's'} available.`);
    } catch (error) {
      setConnectionMessage(error instanceof Error ? error.message : 'Could not connect to the recipe server.');
    } finally { setBusy(false); }
  };

  return <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text style={styles.eyebrow}>LOCAL NETWORK</Text><Text style={styles.sectionTitle}>Recipe library</Text>
    <View style={styles.planner}><Field label="RECIPE SERVER ADDRESS" value={serverUrl} onChangeText={setServerUrl} placeholder="http://192.168.1.20:4173" /><Text style={styles.detailNotes}>Use the PC's local IP address and port 4173. Both devices must be on the same Wi-Fi or LAN.</Text><Button title={busy ? 'Connecting…' : 'Connect and browse'} onPress={refresh} secondary /></View>
    {status ? <Text style={styles.detailNotes}>{status}</Text> : null}
    <View style={styles.buttonRow}><Button title={syncing ? 'Syncing…' : 'Sync my public recipes'} onPress={onSync} /></View>
    <View style={styles.searchBox}><TextInput value={query} onChangeText={setQuery} placeholder="Search public recipes" placeholderTextColor={palette.muted} style={styles.searchInput} returnKeyType="search" /></View>
    {visibleRecipes.length === 0 ? <View style={styles.empty}><Text style={styles.emptyTitle}>{remoteRecipes.length ? 'No matching recipes' : 'No recipes loaded'}</Text><Text style={styles.body}>Connect to the PC server to browse recipes that their owners have published.</Text></View> : visibleRecipes.map(recipe => {
      const alreadyDownloaded = downloadedIds.has(recipe.id);
      return <View key={recipe.id} style={styles.recipeCard}><View style={styles.cardBody}><Text style={styles.recipeCategory}>{recipe.category || 'Other'}</Text><Text style={styles.recipeTitle}>{recipe.title}</Text><Text style={styles.hint}>{recipe.servings} servings · {splitLines(recipe.ingredientsText).length} ingredients</Text><Text numberOfLines={4} style={[styles.detailNotes, { marginTop: 10 }]}>{splitLines(recipe.ingredientsText).slice(0, 4).join('\n')}</Text><Pressable disabled={alreadyDownloaded} onPress={() => onDownload(recipe)} style={[styles.button, alreadyDownloaded && styles.secondaryButton, { marginTop: 14 }]}><Text style={[styles.buttonText, alreadyDownloaded && styles.secondaryButtonText]}>{alreadyDownloaded ? 'Already downloaded' : 'Download recipe'}</Text></Pressable></View></View>;
    })}
  </ScrollView>;
}

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [shopping, setShopping] = useState<ShoppingEntry[]>([]);
  const [ready, setReady] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [serverUrl, setServerUrl] = useState('');
  const [pendingServerDeletes, setPendingServerDeletes] = useState<string[]>([]);
  const [libraryStatus, setLibraryStatus] = useState('');
  const [syncingLibrary, setSyncingLibrary] = useState(false);
  const [tab, setTab] = useState<Tab>('recipes');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Recipe | null>(null);
  const [viewingRecipeId, setViewingRecipeId] = useState<string | null>(null);
  const [detailServings, setDetailServings] = useState(4);
  const [form, setForm] = useState<Recipe>(emptyRecipe());
  const [searchText, setSearchText] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [selected, setSelected] = useState<string[]>([]);
  const [cookRecipe, setCookRecipe] = useState<string | null>(null);
  const [cookServings, setCookServings] = useState(4);
  const [stepIndex, setStepIndex] = useState(0);
  const [servingOverrides, setServingOverrides] = useState<Record<string, number>>({});
  const [expanded, setExpanded] = useState<string[]>([]);
  const [convertValue, setConvertValue] = useState('1');
  const [convertFrom, setConvertFrom] = useState('cup');
  const [convertTo, setConvertTo] = useState('ml');
  const [conversion, setConversion] = useState<string | null>(null);
  const palette = isDark ? darkPalette : lightPalette;
  const styles = useMemo(() => makeStyles(palette), [isDark]);

  useEffect(() => { AsyncStorage.getItem(STORAGE_KEY).then(raw => { if (raw) { const saved = JSON.parse(raw); setRecipes((saved.recipes ?? []).map((recipe: Recipe) => ({ ...recipe, category: recipe.category || 'Other', isPublic: recipe.isPublic === true }))); setShopping(saved.shopping ?? []); setIsDark(saved.isDark === true); setServerUrl(saved.serverUrl ?? ''); setPendingServerDeletes(saved.pendingServerDeletes ?? []); } }).catch(() => Alert.alert('Could not load recipes', 'Your saved data could not be read.')).finally(() => setReady(true)); }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ recipes, shopping, isDark, serverUrl, pendingServerDeletes })).catch(() => Alert.alert('Could not save', 'Check available storage on your device.')); }, [recipes, shopping, isDark, serverUrl, pendingServerDeletes, ready]);

  const beginNew = () => { setEditing(null); setForm(emptyRecipe()); setFormOpen(true); };
  const beginEdit = (recipe: Recipe) => { setViewingRecipeId(null); setEditing(recipe); setForm({ ...recipe }); setFormOpen(true); };
  const saveRecipe = () => {
    if (!form.title.trim()) { Alert.alert('Add a recipe name', 'Give this recipe a name before saving.'); return; }
    const now = new Date().toISOString();
    const saved: Recipe = { ...form, title: form.title.trim(), category: form.category.trim() || 'Other', publicId: form.isPublic ? form.publicId || createPublicId() : form.publicId, servings: Math.max(1, Number(form.servings) || 1), id: editing?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, createdAt: editing?.createdAt ?? now, updatedAt: now };
    setRecipes(current => editing ? current.map(item => item.id === editing.id ? saved : item) : [saved, ...current]);
    if (saved.isPublic && saved.publicId) setPendingServerDeletes(ids => ids.filter(id => id !== saved.publicId));
    if (serverUrl.trim() && saved.isPublic && saved.publicId) {
      publishRecipe(serverUrl, saved).then(() => setLibraryStatus(`Published “${saved.title}”.`)).catch(() => setLibraryStatus(`Saved “${saved.title}” locally. Publish is pending until the server is reachable.`));
    } else if (serverUrl.trim() && !saved.isPublic && saved.publicId) {
      unpublishRecipe(serverUrl, saved.publicId).then(() => setLibraryStatus(`Removed “${saved.title}” from the public library.`)).catch(() => setLibraryStatus(`Saved “${saved.title}” as private. Server removal is pending.`));
    } else if (saved.isPublic) {
      setLibraryStatus(`Saved “${saved.title}” locally. Open Library and sync when the server is available.`);
    }
    setForm(emptyRecipe()); setEditing(null); setFormOpen(false); setViewingRecipeId(null);
  };
  const deleteRecipe = (recipe: Recipe) => Alert.alert('Delete recipe?', `"${recipe.title}" will be removed from your recipe book.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { if (recipe.publicId) { if (serverUrl.trim()) unpublishRecipe(serverUrl, recipe.publicId).catch(() => setPendingServerDeletes(ids => [...new Set([...ids, recipe.publicId!])])) ; else setPendingServerDeletes(ids => [...new Set([...ids, recipe.publicId!])]); } setRecipes(list => list.filter(item => item.id !== recipe.id)); setViewingRecipeId(current => current === recipe.id ? null : current); } }]);
  const syncLibrary = async () => {
    if (!serverUrl.trim()) { setLibraryStatus('Enter the PC server address first.'); return; }
    setSyncingLibrary(true);
    let published = 0;
    let removed = 0;
    let failed = 0;
    try {
      await checkRecipeServer(serverUrl);
      const deleteIds = new Set([...pendingServerDeletes, ...recipes.filter(recipe => !recipe.isPublic && recipe.publicId).map(recipe => recipe.publicId as string)]);
      const remainingDeletes: string[] = [];
      for (const id of deleteIds) {
        try { await unpublishRecipe(serverUrl, id); removed += 1; }
        catch { remainingDeletes.push(id); failed += 1; }
      }
      setPendingServerDeletes(remainingDeletes);
      for (const recipe of recipes.filter(item => item.isPublic)) {
        const publicRecipe = recipe.publicId ? recipe : { ...recipe, publicId: createPublicId() };
        try {
          await publishRecipe(serverUrl, publicRecipe);
          published += 1;
          if (publicRecipe.publicId !== recipe.publicId) setRecipes(current => current.map(item => item.id === recipe.id ? publicRecipe : item));
        } catch { failed += 1; }
      }
      setLibraryStatus(`Sync finished: ${published} published/updated, ${removed} removed${failed ? `, ${failed} pending` : ''}.`);
    } catch (error) {
      setLibraryStatus(error instanceof Error ? error.message : 'Could not reach the recipe server.');
    } finally { setSyncingLibrary(false); }
  };
  const downloadRecipe = (remoteRecipe: Recipe) => {
    if (recipes.some(recipe => recipe.downloadedFromServerId === remoteRecipe.id)) { setLibraryStatus('You already downloaded this recipe.'); return; }
    const localRecipe: Recipe = { ...remoteRecipe, id: `download-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, isPublic: false, publicId: undefined, downloadedFromServerId: remoteRecipe.id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    setRecipes(current => [localRecipe, ...current]);
    setLibraryStatus(`Downloaded “${remoteRecipe.title}” to this device.`);
    setTab('recipes'); setViewingRecipeId(localRecipe.id); setDetailServings(localRecipe.servings);
  };
  const addPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert('Photo access needed', 'Allow photo access to add a dish picture.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 0.7, base64: true });
    if (!result.canceled) setForm(current => ({ ...current, photos: [...current.photos, ...result.assets.map(asset => asset.base64 ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}` : asset.uri)] }));
  };

  const addToShopping = () => {
    const additions: ShoppingEntry[] = recipes.filter(recipe => selected.includes(recipe.id)).flatMap(recipe => {
      const targetServings = servingOverrides[recipe.id] ?? recipe.servings;
      return splitLines(recipe.ingredientsText).map(line => {
        const parsed = parseIngredientLine(line);
        return { id: `${recipe.id}-${parsed.id}`, name: parsed.name, amount: scaleAmount(parsed.amount, recipe.servings, targetServings), unit: parsed.unit, recipeTitle: recipe.title, checked: false };
      });
    });
    setShopping(current => [...current, ...additions]); setSelected([]); setTab('shopping');
  };
  const groupedShopping = useMemo(() => {
    const groups = new Map<string, ShoppingEntry[]>();
    shopping.forEach(entry => { const key = `${entry.name.toLowerCase()}|${entry.unit.toLowerCase()}`; groups.set(key, [...(groups.get(key) ?? []), entry]); });
    return Array.from(groups.entries()).map(([key, entries]) => ({ key, name: entries[0].name, unit: entries[0].unit, entries, total: entries.every(item => item.amount !== null) ? entries.reduce((sum, item) => sum + (item.amount ?? 0), 0) : null }));
  }, [shopping]);
  const categories = useMemo(() => ['All', ...new Set([...DEFAULT_CATEGORIES, ...recipes.map(recipe => recipe.category).filter(Boolean)])], [recipes]);
  const filteredRecipes = useMemo(() => {
    const query = searchText.trim().toLocaleLowerCase();
    return recipes.filter(recipe => {
      const category = recipe.category || 'Other';
      const matchesCategory = activeCategory === 'All' || category.toLocaleLowerCase() === activeCategory.toLocaleLowerCase();
      const searchable = `${recipe.title}\n${recipe.category}\n${recipe.ingredientsText}\n${recipe.stepsText}\n${recipe.notes}`.toLocaleLowerCase();
      return matchesCategory && (!query || searchable.includes(query));
    });
  }, [recipes, searchText, activeCategory]);

  const currentCook = recipes.find(recipe => recipe.id === cookRecipe);
  const viewingRecipe = recipes.find(recipe => recipe.id === viewingRecipeId);
  const steps = currentCook ? splitLines(currentCook.stepsText) : [];
  const toggleSelected = (id: string) => setSelected(items => items.includes(id) ? items.filter(item => item !== id) : [...items, id]);
  const toggleChecked = (id: string) => setShopping(items => items.map(item => item.id === id ? { ...item, checked: !item.checked } : item));

  if (!ready) return <SafeAreaView style={styles.safe}><Text style={styles.loading}>Opening your recipe book…</Text></SafeAreaView>;

  return <ThemeContext.Provider value={{ palette, styles }}><SafeAreaView style={styles.safe}><StatusBar style={isDark ? "light" : "dark"} /><View style={styles.topbar}><View><Text style={styles.eyebrow}>YOUR KITCHEN, ORGANIZED</Text><Text style={styles.brand}>Recipe Book</Text></View><Pressable onPress={() => setIsDark(value => !value)} style={styles.themeToggle} accessibilityRole="button" accessibilityLabel={`Switch to ${isDark ? "light" : "dark"} mode`}><Text style={styles.themeToggleText}>{isDark ? "Light mode" : "Dark mode"}</Text></Pressable></View>
    <View style={styles.tabs}>{(['recipes', 'shopping', 'cook', 'library'] as Tab[]).map(item => <Pressable key={item} onPress={() => { setTab(item); setForm(emptyRecipe()); setEditing(null); setFormOpen(false); setViewingRecipeId(null); }} style={[styles.tab, tab === item && styles.activeTab]}><Text style={[styles.tabText, tab === item && styles.activeTabText]}>{item === 'recipes' ? 'Recipes' : item === 'shopping' ? 'Shopping' : item === 'cook' ? 'Cook mode' : 'Library'}</Text></Pressable>)}</View>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {tab === 'recipes' && <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {formOpen ? <>
          <Text style={styles.sectionTitle}>{editing ? 'Edit recipe' : 'New recipe'}</Text><Field label="RECIPE NAME" value={form.title} onChangeText={title => setForm(current => ({ ...current, title }))} placeholder="e.g. Sunday tomato pasta" />
          <Text style={styles.label}>CATEGORY</Text><View style={styles.categoryChips}>{DEFAULT_CATEGORIES.map(category => <Pressable key={category} onPress={() => setForm(current => ({ ...current, category }))} style={[styles.categoryChip, form.category === category && styles.categoryChipActive]}><Text style={[styles.categoryChipText, form.category === category && styles.categoryChipTextActive]}>{category}</Text></Pressable>)}</View><Field label="OR ENTER A CUSTOM CATEGORY" value={form.category && !DEFAULT_CATEGORIES.includes(form.category) ? form.category : ''} onChangeText={category => setForm(current => ({ ...current, category: category.trimStart() }))} placeholder="e.g. Family favorites" />
          <Pressable onPress={() => setForm(current => ({ ...current, isPublic: !current.isPublic, publicId: current.isPublic ? current.publicId : current.publicId || createPublicId() }))} style={styles.shareSetting}><View style={[styles.checkbox, form.isPublic && styles.checkedBox]}>{form.isPublic && <Text style={styles.checkmark}>✓</Text>}</View><View style={styles.shareTextWrap}><Text style={styles.recipeTitle}>{form.isPublic ? 'Public on your LAN' : 'Private on this device'}</Text><Text style={styles.hint}>{form.isPublic ? 'Sync uploads this recipe to your PC so other devices can find it.' : 'This recipe stays on this device and is not uploaded.'}</Text></View></Pressable>
          <View style={styles.servings}><View><Text style={styles.label}>SERVINGS</Text><Text style={styles.hint}>How many portions does this make?</Text></View><TextInput value={String(form.servings)} onChangeText={value => setForm(current => ({ ...current, servings: Number(value) || 1 }))} keyboardType="numeric" style={styles.servingsInput} /></View>
          <Field label="INGREDIENTS" value={form.ingredientsText} onChangeText={ingredientsText => setForm(current => ({ ...current, ingredientsText }))} placeholder={'One ingredient per line\n2 cups flour\n200 g tomatoes'} multiline />
          <Field label="PROCESS / STEPS" value={form.stepsText} onChangeText={stepsText => setForm(current => ({ ...current, stepsText }))} placeholder={'Write each cooking step on a new line'} multiline />
          <Field label="ADDITIONAL NOTES" value={form.notes} onChangeText={notes => setForm(current => ({ ...current, notes }))} placeholder="Substitutions, timing, tips…" multiline />
          <Button title="Add dish photos (optional)" onPress={addPhoto} secondary />
          {!!form.photos.length && <ScrollView horizontal style={styles.photoRow}>{form.photos.map(uri => <Image key={uri} source={{ uri }} style={styles.photo} />)}</ScrollView>}
          <View style={styles.buttonRow}><Button title="Save recipe" onPress={saveRecipe} /><Button title="Cancel" onPress={() => { setForm(emptyRecipe()); setEditing(null); setFormOpen(false); }} secondary /></View>
        </> : viewingRecipe ? <RecipeDetail recipe={viewingRecipe} servings={detailServings} setServings={setDetailServings} onBack={() => setViewingRecipeId(null)} onEdit={() => beginEdit(viewingRecipe)} onCook={() => { setCookRecipe(viewingRecipe.id); setCookServings(detailServings); setStepIndex(0); setViewingRecipeId(null); setTab("cook"); }} onDelete={() => deleteRecipe(viewingRecipe)} /> : <>
          <View style={styles.headline}><View><Text style={styles.eyebrow}>SAVED RECIPES</Text><Text style={styles.sectionTitle}>What sounds good?</Text></View><Pressable style={styles.addButton} onPress={beginNew}><Text style={styles.addButtonText}>＋</Text></Pressable></View>
          {recipes.length === 0 ? <View style={styles.empty}><Text style={styles.emptyIcon}>?</Text><Text style={styles.emptyTitle}>Your recipe book starts here</Text><Text style={styles.body}>Add a dish you love. You can fill in ingredients and steps now, then add a photo when you have cooked it.</Text><Button title="Create first recipe" onPress={beginNew} /></View> : <>
            <View style={styles.searchBox}><Text style={styles.searchIcon}>Search</Text><TextInput value={searchText} onChangeText={setSearchText} placeholder="Search recipes or ingredients" placeholderTextColor={palette.muted} returnKeyType="search" style={styles.searchInput} /><Pressable onPress={() => setSearchText('')} hitSlop={10}>{searchText.length > 0 ? <Text style={styles.clearSearch}>Clear</Text> : null}</Pressable></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryFilterRow}>{categories.map(category => <Pressable key={category} onPress={() => setActiveCategory(category)} style={[styles.categoryChip, activeCategory === category && styles.categoryChipActive]}><Text style={[styles.categoryChipText, activeCategory === category && styles.categoryChipTextActive]}>{category}</Text></Pressable>)}</ScrollView>
            {filteredRecipes.length === 0 ? <View style={styles.empty}><Text style={styles.emptyTitle}>No recipes found</Text><Text style={styles.body}>Try a different search or category.</Text><Button title="Clear search and filters" onPress={() => { setSearchText(''); setActiveCategory('All'); }} secondary /></View> : filteredRecipes.map(recipe => <RecipeCard key={recipe.id} recipe={recipe} onOpen={() => { setViewingRecipeId(recipe.id); setDetailServings(recipe.servings); }} onEdit={() => beginEdit(recipe)} onCook={() => { setCookRecipe(recipe.id); setCookServings(recipe.servings); setStepIndex(0); setTab("cook"); }} onDelete={() => deleteRecipe(recipe)} />)}
          </>}
        </>}
      </ScrollView>}
      {tab === 'shopping' && <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>PLAN YOUR WEEK</Text><Text style={styles.sectionTitle}>Shopping list</Text>
        <View style={styles.converter}><Text style={styles.label}>QUICK MEASUREMENT CONVERTER</Text><View style={styles.converterRow}><TextInput value={convertValue} onChangeText={setConvertValue} keyboardType="decimal-pad" style={[styles.input, styles.converterInput]} /><TextInput value={convertFrom} onChangeText={setConvertFrom} autoCapitalize="none" style={[styles.input, styles.converterUnit]} /><Text style={styles.toText}>to</Text><TextInput value={convertTo} onChangeText={setConvertTo} autoCapitalize="none" style={[styles.input, styles.converterUnit]} /></View><Button title="Convert" secondary onPress={() => { const entered = Number(convertValue.replace(',', '.')); const result = Number.isFinite(entered) ? convertMeasurement(entered, convertFrom.trim(), convertTo.trim()) : null; setConversion(result === null ? 'Those units are not compatible. Try mass (g, kg, oz, lb) or volume (ml, l, tsp, tbsp, cup).' : `${Number(result.toFixed(3))} ${convertTo}`); }} />{conversion ? <Text style={styles.conversionResult}>{conversion}</Text> : null}</View>
        {recipes.length > 0 && <View style={styles.planner}><Text style={styles.label}>ADD RECIPES TO THIS LIST</Text>{recipes.map(recipe => <Pressable key={recipe.id} onPress={() => toggleSelected(recipe.id)} style={styles.pickRow}><View style={[styles.checkbox, selected.includes(recipe.id) && styles.checkedBox]}>{selected.includes(recipe.id) && <Text style={styles.checkmark}>✓</Text>}</View><Text style={styles.pickName}>{recipe.title}</Text><Text style={styles.hint}>{recipe.servings} servings</Text></Pressable>)}{selected.map(id => { const recipe = recipes.find(item => item.id === id); return recipe ? <View key={id} style={styles.scaleRow}><Text style={styles.hint}>Servings for {recipe.title}</Text><View style={styles.stepper}><Pressable onPress={() => setServingOverrides(old => ({ ...old, [id]: Math.max(1, (old[id] ?? recipe.servings) - 1) }))}><Text style={styles.stepperText}>−</Text></Pressable><Text style={styles.stepperValue}>{servingOverrides[id] ?? recipe.servings}</Text><Pressable onPress={() => setServingOverrides(old => ({ ...old, [id]: (old[id] ?? recipe.servings) + 1 }))}><Text style={styles.stepperText}>＋</Text></Pressable></View></View> : null; })}<Button title={`Add selected recipes${selected.length ? ` (${selected.length})` : ''}`} onPress={addToShopping} /></View>}
        {groupedShopping.length === 0 ? <View style={styles.empty}><Text style={styles.emptyIcon}>▢</Text><Text style={styles.emptyTitle}>Nothing on the list yet</Text><Text style={styles.body}>Choose the recipes you want to make and add their ingredients here.</Text></View> : <><View style={styles.listHeader}><Text style={styles.label}>INGREDIENTS · {groupedShopping.length}</Text><Pressable onPress={() => setShopping([])}><Text style={styles.delete}>Clear list</Text></Pressable></View>{groupedShopping.map(group => <View key={group.key} style={styles.shoppingGroup}><Pressable onPress={() => setExpanded(items => items.includes(group.key) ? items.filter(key => key !== group.key) : [...items, group.key])} style={styles.shoppingRow}><Pressable onPress={() => group.entries.forEach(entry => toggleChecked(entry.id))} style={[styles.checkbox, group.entries.every(entry => entry.checked) && styles.checkedBox]}>{group.entries.every(entry => entry.checked) && <Text style={styles.checkmark}>✓</Text>}</Pressable><View style={styles.shoppingText}><Text style={[styles.shoppingName, group.entries.every(entry => entry.checked) && styles.struck]}>{group.name}</Text><Text style={styles.hint}>{group.total !== null ? `${Number(group.total.toFixed(2))} ${group.unit}` : 'amount not specified'}</Text></View><Text style={styles.expand}>{expanded.includes(group.key) ? '−' : '+'}</Text></Pressable>{expanded.includes(group.key) && <View style={styles.sourceList}>{group.entries.map(entry => <Text key={entry.id} style={styles.source}>{entry.recipeTitle}: {entry.amount ?? 'some'} {entry.unit}</Text>)}</View>}</View>)}</>}
      </ScrollView>}
      {tab === 'cook' && <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>HANDS-FREE READING</Text><Text style={styles.sectionTitle}>Cooking mode</Text>
        {!currentCook ? <View style={styles.empty}><Text style={styles.emptyIcon}>◷</Text><Text style={styles.emptyTitle}>Choose a recipe to cook</Text><Text style={styles.body}>Cooking mode keeps your place and shows one step at a time.</Text>{recipes.map(recipe => <Pressable key={recipe.id} onPress={() => { setCookRecipe(recipe.id); setCookServings(recipe.servings); setStepIndex(0); }} style={styles.pickRow}><Text style={styles.pickName}>{recipe.title}</Text><Text style={styles.action}>Start →</Text></Pressable>)}</View> : <View style={styles.cookCard}><Text style={styles.cookName}>{currentCook.title}</Text><View style={styles.cookMeta}><Text style={styles.hint}>Step {steps.length ? stepIndex + 1 : 0} of {steps.length}</Text><View style={styles.stepper}><Pressable onPress={() => setCookServings(value => Math.max(1, value - 1))}><Text style={styles.stepperText}>−</Text></Pressable><Text style={styles.stepperValue}>{cookServings} servings</Text><Pressable onPress={() => setCookServings(value => value + 1)}><Text style={styles.stepperText}>＋</Text></Pressable></View></View><View style={styles.progressTrack}><View style={[styles.progress, { width: `${steps.length ? ((stepIndex + 1) / steps.length) * 100 : 0}%` }]} /></View>{steps.length ? <Text style={styles.stepText}>{steps[stepIndex]}</Text> : <Text style={styles.body}>No steps yet. Edit this recipe to add the process.</Text>}<View style={styles.buttonRow}><Button title="← Back" secondary onPress={() => setStepIndex(index => Math.max(0, index - 1))} /><Button title={stepIndex >= steps.length - 1 ? 'Finish' : 'Next step →'} onPress={() => { if (stepIndex >= steps.length - 1) { setCookRecipe(null); setTab('recipes'); } else setStepIndex(index => index + 1); }} /></View><Text style={styles.label}>INGREDIENTS</Text>{splitLines(currentCook.ingredientsText).map((line, index) => { const item = parseIngredientLine(line); const amount = scaleAmount(item.amount, currentCook.servings, cookServings); const scaled = amount === null ? line : `${Number(amount.toFixed(2))}${item.unit ? ` ${item.unit}` : ''} ${item.name}`; return <Text key={`${index}-${line}`} style={styles.ingredientLine}>•  {scaled}</Text>; })}{currentCook.notes ? <><Text style={[styles.label, { marginTop: 22 }]}>NOTES</Text><Text style={styles.body}>{currentCook.notes}</Text></> : null}</View>}
      </ScrollView>}
      {tab === 'library' && <LibraryScreen serverUrl={serverUrl} setServerUrl={setServerUrl} recipes={recipes} onSync={syncLibrary} onDownload={downloadRecipe} syncing={syncingLibrary} status={libraryStatus} />}
    </KeyboardAvoidingView>
  </SafeAreaView></ThemeContext.Provider>;
}
