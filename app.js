const imageUpload = document.getElementById('imageUpload');
const glitchBtn = document.getElementById('glitchBtn');
const resetBtn = document.getElementById('resetBtn');
const downloadBtn = document.getElementById('downloadBtn');
const canvas = document.getElementById('glitchCanvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const placeholder = document.getElementById('placeholder');
const uploadLabel = document.getElementById('uploadLabel');

let originalImageData = null;
let currentImage = new Image();

// Canvas max size to ensure performance during pixel manipulation
const MAX_WIDTH = 1200;
const MAX_HEIGHT = 1200;

imageUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        currentImage.onload = () => {
            let width = currentImage.width;
            let height = currentImage.height;

            // Scale down if necessary
            if (width > MAX_WIDTH || height > MAX_HEIGHT) {
                const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
                width = Math.floor(width * ratio);
                height = Math.floor(height * ratio);
            }

            canvas.width = width;
            canvas.height = height;

            // Draw image to canvas
            ctx.drawImage(currentImage, 0, 0, width, height);
            
            // Store the original image data to allow resetting
            originalImageData = ctx.getImageData(0, 0, width, height);

            // Update UI state
            placeholder.style.display = 'none';
            uploadLabel.textContent = '[ CHANGE_IMAGE ]';
            glitchBtn.disabled = false;
            resetBtn.disabled = false;
            downloadBtn.disabled = false;
        };
        currentImage.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

resetBtn.addEventListener('click', () => {
    if (originalImageData) {
        ctx.putImageData(originalImageData, 0, 0);
    }
});

downloadBtn.addEventListener('click', () => {
    if (!originalImageData) return;
    const link = document.createElement('a');
    link.download = 'vhs_glitch_art.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
});

glitchBtn.addEventListener('click', () => {
    if (!originalImageData) return;
    
    // Start glitching from the CURRENT state so effects can be stacked
    let imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let pixels = imgData.data;

    const width = canvas.width;
    const height = canvas.height;

    // We will create a new ImageData array to put results into
    let newImgData = new ImageData(new Uint8ClampedArray(pixels), width, height);
    let newPixels = newImgData.data;

    // --- 1. RGB CHANNEL SHIFT (Chromatic Aberration) ---
    // Shift either Red (0) or Blue (2) channel horizontally
    const shiftAmountX = Math.floor(Math.random() * 20) + 5; 
    const channelToShift = Math.random() > 0.5 ? 0 : 2; 
    const direction = Math.random() > 0.5 ? 1 : -1;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const index = (y * width + x) * 4;
            const shiftedX = x + (shiftAmountX * direction);

            if (shiftedX >= 0 && shiftedX < width) {
                const shiftedIndex = (y * width + shiftedX) * 4;
                newPixels[shiftedIndex + channelToShift] = pixels[index + channelToShift];
            }
        }
    }

    // Update pixels array to the newly shifted one for subsequent effects
    pixels = newPixels;

    // --- 2. HORIZONTAL BLOCK / SLICE SHIFT ---
    const numSlices = Math.floor(Math.random() * 15) + 5;
    for (let i = 0; i < numSlices; i++) {
        const sliceY = Math.floor(Math.random() * height);
        const sliceHeight = Math.floor(Math.random() * (height * 0.1)) + 2; // Random slice height up to 10%
        const sliceShiftX = Math.floor(Math.random() * 80) - 40; // Shift -40 to 40 px

        for (let y = sliceY; y < sliceY + sliceHeight && y < height; y++) {
            const rowStart = (y * width) * 4;
            // Create a copy of the current row
            const tempRow = new Uint8ClampedArray(pixels.buffer, rowStart, width * 4).slice();
            const rowData = new Uint8ClampedArray(pixels.buffer, rowStart, width * 4);
            
            for (let x = 0; x < width; x++) {
                let newX = x + sliceShiftX;
                // Wrap around edges
                if (newX < 0) newX += width;
                if (newX >= width) newX -= width;

                const destIdx = newX * 4;
                const srcIdx = x * 4;

                rowData[destIdx] = tempRow[srcIdx];
                rowData[destIdx + 1] = tempRow[srcIdx + 1];
                rowData[destIdx + 2] = tempRow[srcIdx + 2];
                rowData[destIdx + 3] = tempRow[srcIdx + 3]; // keep alpha
            }
        }
    }

    // --- 3. NOISE INJECTION ---
    const noiseDensity = 0.03; // 3% of total pixels will be noisy
    const totalPixels = width * height;
    const numNoisePixels = Math.floor(totalPixels * noiseDensity);

    for (let i = 0; i < numNoisePixels; i++) {
        const x = Math.floor(Math.random() * width);
        const y = Math.floor(Math.random() * height);
        const idx = (y * width + x) * 4;

        // Randomly pick a neon color or white for noise
        const randColor = Math.random();
        if (randColor < 0.25) {
            // Neon Pink (#ff00ff)
            pixels[idx] = 255; pixels[idx+1] = 0; pixels[idx+2] = 255;
        } else if (randColor < 0.5) {
            // Neon Blue (#00ffff)
            pixels[idx] = 0; pixels[idx+1] = 255; pixels[idx+2] = 255;
        } else if (randColor < 0.75) {
            // Neon Green (#39ff14)
            pixels[idx] = 57; pixels[idx+1] = 255; pixels[idx+2] = 20;
        } else {
            // White
            pixels[idx] = 255; pixels[idx+1] = 255; pixels[idx+2] = 255;
        }
    }

    // Apply the manipulated image data back to the canvas
    ctx.putImageData(newImgData, 0, 0);

    // --- 4. HARD SCANLINES (Optional direct canvas drawing) ---
    // CSS scanlines look good, but adding direct black lines to the data makes the download image also look VHS-like.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    for (let y = 0; y < height; y += 4) {
        ctx.fillRect(0, y, width, 1);
    }
});
