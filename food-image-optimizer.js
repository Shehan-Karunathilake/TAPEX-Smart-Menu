/* TAPEX — browser-only food photo optimization. No uploads or auth here. */
(() => {
    "use strict";
    const MB = 1024 * 1024;
    const allowed = new Set(["image/jpeg","image/png","image/webp"]);
    const maxEdge = 1600, target = 500 * 1024, uploadLimit = 5 * MB;
    function validateSource(file) {
        if (!file || !allowed.has(file.type) || !file.size || file.size > 20 * MB) {
            throw new Error("Choose a JPEG, PNG or WebP image up to 20 MB before optimization.");
        }
    }
    function sizeText(bytes) {
        return bytes >= MB ? `${(bytes / MB).toFixed(2)} MB` : `${Math.max(1,Math.round(bytes / 1024))} KB`;
    }
    async function decode(file) {
        if (typeof createImageBitmap === "function") {
            try {
                const bitmap = await createImageBitmap(file);
                return {image:bitmap,width:bitmap.width,height:bitmap.height,release:()=>bitmap.close()};
            } catch { /* HTML image fallback for browsers with limited bitmap support. */ }
        }
        const url = URL.createObjectURL(file);
        try {
            const image = new Image();
            await new Promise((resolve,reject)=>{
                image.onload=resolve; image.onerror=()=>reject(new Error("The selected image could not be decoded."));
                image.src=url;
            });
            return {image,width:image.naturalWidth,height:image.naturalHeight,release:()=>URL.revokeObjectURL(url)};
        } catch (error) { URL.revokeObjectURL(url); throw error; }
    }
    function encode(canvas,type,quality) {
        return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob && blob.size ? resolve(blob) : reject(new Error("Photo encoding failed. Try a smaller image.")),type,quality));
    }
    async function optimize(file) {
        validateSource(file);
        const decoded = await decode(file);
        let canvas;
        try {
            const {width,height,image} = decoded;
            if (!width || !height || width*height > 32000000) throw new Error("Choose an image of 32 megapixels or less.");
            const fits = Math.max(width,height) <= maxEdge;
            if (fits && file.size <= target) return file;
            const ratio = Math.min(1,maxEdge/Math.max(width,height));
            canvas = document.createElement("canvas");
            canvas.width=Math.max(1,Math.round(width*ratio)); canvas.height=Math.max(1,Math.round(height*ratio));
            const context=canvas.getContext("2d");
            if (!context) throw new Error("Image optimization is unavailable in this browser.");
            context.imageSmoothingEnabled=true; context.imageSmoothingQuality="high";
            context.drawImage(image,0,0,canvas.width,canvas.height);
            let best=await encode(canvas,"image/webp",0.86);
            if (best.type === "image/webp" && best.size > target) {
                for (const quality of [0.78,0.70]) {
                    const candidate=await encode(canvas,"image/webp",quality);
                    if (candidate.size < best.size) best=candidate;
                    if (best.size <= target) break;
                }
            } else if (best.type !== "image/webp" && file.type === "image/jpeg") {
                best=await encode(canvas,"image/jpeg",0.84);
            }
            // Do not inflate an already suitably sized source. Keep transparency on PNG fallback.
            if (fits && file.size <= uploadLimit && file.size <= best.size) return file;
            if (!allowed.has(best.type) || best.size > uploadLimit) throw new Error("Optimized photo still exceeds 5 MB. Choose a smaller image.");
            const extension={"image/webp":"webp","image/png":"png","image/jpeg":"jpg"}[best.type];
            return new File([best],`food-photo.${extension}`,{type:best.type,lastModified:Date.now()});
        } finally {
            decoded.release();
            if (canvas) {canvas.width=0;canvas.height=0;}
        }
    }
    window.TapexFoodImage=Object.freeze({validateSource,optimize,sizeText});
})();
