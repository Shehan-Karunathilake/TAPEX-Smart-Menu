
/* TAPEX Smart Menu Pro
   Production Build for Cloudflare Pages
*/

const fs = require("node:fs");
const path = require("node:path");

const root = __dirname;
const output = path.join(root, "dist");

const files = [
    // Customer website
    "index.html",
    "style.css",
    "script.js",
    "final-ui.css",
    "reviews.css",
    "reviews.js",
    "restaurant-hero.css",
    "restaurant-hero.js",

    // Admin dashboard
    "admin.html",
    "admin.css",
    "admin.js",
    "management.js",
    "categories.css",
    "categories.js",
    "settings.css",
    "settings.js",
    "admin-reviews.css",
    "admin-reviews.js",

    // Supabase public client
    "supabase.js"
];

const assetFolders = [
    "assets/abeys/food",
    "assets/abeys/hero",
    "assets/abeys/hero-enhanced"
];

const imageExtensions = new Set([
    ".jpg",
    ".jpeg",
    ".png",
    ".webp"
]);

// Check required files and folders
for (const file of files) {
    if (!fs.existsSync(path.join(root, file))) {
        throw new Error(`Missing required file: ${file}`);
    }
}

for (const folder of assetFolders) {
    if (!fs.existsSync(path.join(root, folder))) {
        throw new Error(`Missing asset folder: ${folder}`);
    }
}

// Recreate generated output folder
fs.rmSync(output, {
    recursive: true,
    force: true
});

fs.mkdirSync(output, {
    recursive: true
});

// Copy website source files
for (const file of files) {
    fs.copyFileSync(
        path.join(root, file),
        path.join(output, file)
    );

    console.log(`Copied: ${file}`);
}

// Copy approved image formats
for (const folder of assetFolders) {
    const source = path.join(root, folder);
    const destination = path.join(output, folder);

    fs.mkdirSync(destination, {
        recursive: true
    });

    for (const entry of fs.readdirSync(source, {
        withFileTypes: true
    })) {
        const extension = path.extname(
            entry.name
        ).toLowerCase();

        if (
            entry.isFile() &&
            imageExtensions.has(extension)
        ) {
            fs.copyFileSync(
                path.join(source, entry.name),
                path.join(destination, entry.name)
            );

            console.log(
                `Copied image: ${folder}/${entry.name}`
            );
        }
    }
}

console.log("");
console.log("TAPEX production build successful!");
console.log("Output directory: dist/");
