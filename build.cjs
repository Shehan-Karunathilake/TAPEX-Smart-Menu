/* TAPEX Smart Menu Pro — Cloudflare Pages production build */
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const output = path.join(root, "dist");
const files = [
    "index.html", "style.css", "script.js", "final-ui.css",
    "tapex-welcome.css", "tapex-welcome.js", "food-details.css",
    "customer-navigation.css", "customer-navigation.js",
    "reviews.css", "reviews.js", "restaurant-hero.css", "restaurant-hero.js",
    "admin.html", "admin.css", "admin.js", "management.js",
    "categories.css", "categories.js", "settings.css", "settings.js",
    "admin-reviews.css", "admin-reviews.js",
    "admin-account.css", "admin-account.js",
    "admin-login.css", "admin-login.js",
    "admin-sidebar.css", "admin-sidebar.js",
    "admin-food-tools.css", "food-image-optimizer.js", "admin-reports.css", "admin-reports.js", "supabase.js"
];
const assetFolders = ["assets/abeys/food", "assets/abeys/hero", "assets/abeys/hero-enhanced"];
const imageExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);
for (const file of files) {
    if (!fs.existsSync(path.join(root, file))) throw new Error(`Missing required file: ${file}`);
}
for (const folder of assetFolders) {
    if (!fs.existsSync(path.join(root, folder))) throw new Error(`Missing asset folder: ${folder}`);
}
fs.rmSync(output, {recursive: true, force: true});
fs.mkdirSync(output, {recursive: true});
for (const file of files) {
    fs.copyFileSync(path.join(root, file), path.join(output, file));
    console.log(`Copied: ${file}`);
}
for (const folder of assetFolders) {
    const source = path.join(root, folder);
    const destination = path.join(output, folder);
    fs.mkdirSync(destination, {recursive: true});
    for (const entry of fs.readdirSync(source, {withFileTypes: true})) {
        if (entry.isFile() && imageExtensions.has(path.extname(entry.name).toLowerCase())) {
            fs.copyFileSync(path.join(source, entry.name), path.join(destination, entry.name));
            console.log(`Copied image: ${folder}/${entry.name}`);
        }
    }
}
console.log("\nTAPEX production build successful!\nOutput directory: dist/");
