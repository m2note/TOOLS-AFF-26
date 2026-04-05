/* tslint:disable */
/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, GenerateContentResponse, Modality, Type } from "@google/genai";
import { blobToDataUrl, delay, downloadFile, parseAndFormatErrorMessage, setupDragAndDrop } from "../utils/helpers.js";

type PoseResult = {
    prompt: string;
    status: 'pending' | 'done' | 'error';
    imageUrl: string | null;
    errorMessage?: string;
};

const SELFIE_POSES = [
    'seorang model yang sedang berpose selfie di depan cermin, terlihat sangat bangga memakai dan memamerkan produk yang diunggah.',
    'pose selfie gaya kasual di depan cermin sambil memegang produk dengan satu tangan agar terlihat jelas di kamera.',
    'pose selfie imut dengan memegang produk di dekat wajah, memberikan senyuman manis ke arah cermin.',
    'pose selfie candid dari samping, menunjukkan detail tekstur dan bentuk produk yang sedang dipakai dengan pencahayaan estetik.'
];

export const PoseSelfie = {
  // DOM Elements
  garmentInputs: [
      document.querySelector('#pose-selfie-garment-input-1') as HTMLInputElement,
      document.querySelector('#pose-selfie-garment-input-2') as HTMLInputElement,
      document.querySelector('#pose-selfie-garment-input-3') as HTMLInputElement,
  ],
  garmentPreviews: [
      document.querySelector('#pose-selfie-garment-preview-1') as HTMLImageElement,
      document.querySelector('#pose-selfie-garment-preview-2') as HTMLImageElement,
      document.querySelector('#pose-selfie-garment-preview-3') as HTMLImageElement,
  ],
   garmentLabels: [
      document.querySelector('#pose-selfie-garment-label-1') as HTMLSpanElement,
      document.querySelector('#pose-selfie-garment-label-2') as HTMLSpanElement,
      document.querySelector('#pose-selfie-garment-label-3') as HTMLSpanElement,
  ],
  clearGarmentButtons: [
      document.querySelector('#pose-selfie-clear-garment-1') as HTMLButtonElement,
      document.querySelector('#pose-selfie-clear-garment-2') as HTMLButtonElement,
      document.querySelector('#pose-selfie-clear-garment-3') as HTMLButtonElement,
  ],
  modelInput: document.querySelector('#pose-selfie-model-input') as HTMLInputElement,
  modelPreview: document.querySelector('#pose-selfie-model-preview') as HTMLImageElement,
  modelLabel: document.querySelector('#pose-selfie-model-label') as HTMLSpanElement,
  clearModelButton: document.querySelector('#pose-selfie-clear-model-button') as HTMLButtonElement,
  generateButton: document.querySelector('#pose-selfie-generate-button') as HTMLButtonElement,
  statusEl: document.querySelector('#pose-selfie-status') as HTMLParagraphElement,
  progressWrapper: document.querySelector('#pose-selfie-progress-wrapper') as HTMLDivElement,
  progressBar: document.querySelector('#pose-selfie-progress-bar') as HTMLDivElement,
  outputContainer: document.querySelector('#pose-selfie-output-container') as HTMLDivElement,
  outputGrid: document.querySelector('#pose-selfie-output-grid') as HTMLDivElement,
  albumActions: document.querySelector('#pose-selfie-album-actions') as HTMLDivElement,
  downloadAllButton: document.querySelector('#pose-selfie-download-all-button') as HTMLButtonElement,
  startOverButton: document.querySelector('#pose-selfie-start-over-button') as HTMLButtonElement,
  autoDownloadToggle: document.querySelector('#pose-selfie-auto-download') as HTMLInputElement,

  // State
  modelImage: null as string | null,
  garmentImages: [null, null, null] as (string | null)[],
  results: [] as PoseResult[],
  isRunning: false,
  concurrency: 2, 
  autoDownloadEnabled: false,

  // Dependencies
  getApiKey: (() => '') as () => string,
  showPreviewModal: ((url: string | null) => {}) as (url: string | null) => void,

  init(dependencies: { getApiKey: () => string; showPreviewModal: (url: string | null) => void; }) {
    this.getApiKey = dependencies.getApiKey;
    this.showPreviewModal = dependencies.showPreviewModal;

    this.garmentInputs.forEach((input, i) => {
        const dropZone = (input.closest('.file-drop-zone') as HTMLLabelElement);
        if (dropZone) {
            setupDragAndDrop(dropZone, input);
        }
        input.addEventListener('change', (e) => this.handleFileUpload(e, 'garment', i));
    });

    this.clearGarmentButtons.forEach((button, i) => {
        button.addEventListener('click', () => this.clearImage('garment', i));
    });
    
    setupDragAndDrop(this.modelInput.closest('.file-drop-zone') as HTMLLabelElement, this.modelInput);
    this.modelInput.addEventListener('change', (e) => this.handleFileUpload(e, 'model'));
    this.clearModelButton.addEventListener('click', () => this.clearImage('model'));

    this.generateButton.addEventListener('click', () => this.generatePoses());
    this.startOverButton.addEventListener('click', () => this.reset());
    this.downloadAllButton.addEventListener('click', () => this.downloadAll());
    this.autoDownloadToggle.addEventListener('change', () => {
        this.autoDownloadEnabled = this.autoDownloadToggle.checked;
    });
    this.autoDownloadEnabled = this.autoDownloadToggle.checked;

    this.outputGrid.addEventListener('click', (e) => this.handleGridClick(e));

    this.updateGenerateButtonState();
  },

  async handleFileUpload(e: Event, type: 'model' | 'garment', index = 0) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;

    try {
      const dataUrl = await blobToDataUrl(file);
      const base64Data = dataUrl.split(',')[1];
      if (type === 'model') {
        this.modelImage = base64Data;
        this.modelPreview.src = dataUrl;
        this.clearModelButton.style.display = 'flex';
        this.modelPreview.classList.remove('image-preview-hidden');
        this.modelLabel.style.display = 'none';
      } else {
        this.garmentImages[index] = base64Data;
        this.garmentPreviews[index].src = dataUrl;
        this.clearGarmentButtons[index].style.display = 'flex';
        this.garmentPreviews[index].classList.remove('image-preview-hidden');
        this.garmentLabels[index].style.display = 'none';
      }
    } catch (error) {
      console.error('Error converting file to base64:', error);
      this.statusEl.innerText = 'Error processing image file.';
    }
    this.updateGenerateButtonState();
  },

  clearImage(type: 'model' | 'garment', index = 0) {
    if (type === 'model') {
        this.modelImage = null;
        this.modelPreview.src = '#';
        this.modelInput.value = '';
        this.clearModelButton.style.display = 'none';
        this.modelPreview.classList.add('image-preview-hidden');
        this.modelLabel.style.display = 'block';
    } else {
        this.garmentImages[index] = null;
        this.garmentPreviews[index].src = '#';
        this.garmentInputs[index].value = '';
        this.clearGarmentButtons[index].style.display = 'none';
        this.garmentPreviews[index].classList.add('image-preview-hidden');
        this.garmentLabels[index].style.display = 'block';
    }
    this.updateGenerateButtonState();
  },

  updateGenerateButtonState() {
      const hasGarment = this.garmentImages.some(img => img !== null);
      const enabled = !!this.modelImage && hasGarment && !this.isRunning;
      this.generateButton.disabled = !enabled;
      if (!this.modelImage || !hasGarment) {
          this.statusEl.innerText = 'Upload model & min. 1 produk untuk memulai.';
      } else {
          this.statusEl.innerText = 'Siap untuk menghasilkan pose selfie.';
      }
  },

  reset() {
      this.clearImage('model');
      this.garmentImages.forEach((_, i) => this.clearImage('garment', i));
      this.results = [];
      this.isRunning = false;
      this.outputContainer.style.display = 'none';
      this.albumActions.style.display = 'none';
      this.outputGrid.innerHTML = '';
      this.updateGenerateButtonState();
  },

  async generatePoses() {
    if (!this.modelImage || !this.garmentImages.some(img => img !== null)) {
        this.statusEl.innerText = 'Please upload a model and at least one product photo.';
        return;
    }
    
    this.isRunning = true;
    this.generateButton.disabled = true;
    this.statusEl.innerText = 'Initializing...';
    this.progressWrapper.style.display = 'block';
    this.progressBar.style.width = '0%';
    this.outputContainer.style.display = 'block';
    this.outputGrid.innerHTML = '';

    this.results = SELFIE_POSES.map(prompt => ({ prompt, status: 'pending', imageUrl: null }));
    this.render();

    const jobs = this.results.map((_, index) => index);
    let completedJobs = 0;
    
    const runJob = async (jobIndex: number) => {
        if (!this.isRunning) return;

        try {
            const result = this.results[jobIndex];
            const basePrompt = `Tugas Anda adalah membuat gambar fotorealistik berkualitas tinggi dari seorang model yang sedang melakukan selfie. Anda harus mengikuti aturan berikut secara mutlak:

**1. Produk Unggahan (SANGAT PENTING):**
Gunakan gambar produk yang diunggah sebagai elemen utama. Jika produk berupa pakaian (kaos, jaket, dress, celana), model WAJIB MEMAKAINYA dengan presisi tinggi pada tekstur, warna, dan logo. Jika produk berupa objek (gantungan kunci, pajangan, botol), model WAJIB MEMEGANGNYA secara alami menghadap ke arah cermin atau kamera.

**2. Konsistensi Karakter:**
Orang dalam gambar yang dihasilkan harus IDENTIK dengan orang di foto model referensi. Jangan ubah fitur wajah, gaya rambut, warna kulit, atau tipe tubuh.

**3. Instruksi Adegan & Pose:**
- Adegan: Seorang person mengambil selfie dengan smartphone di depan cermin besar yang berdiri.
- Pose: ${result.prompt}.
- Latar: Kamar yang modern, rapi, dan memiliki pencahayaan estetik yang terang.

**4. Kualitas & Anatomi:**
- Hasil akhir harus fotorealistik, tajam, dan profesional.
- HINDARI distorsi anatomi. Tangan harus memiliki lima jari yang sempurna. Pastikan produk terlihat jelas dan tidak menyatu (merge) dengan tubuh secara aneh.

Output hanya berupa gambar akhir yang dihasilkan.`;
            
            const parts = [];
            this.garmentImages.forEach(g => {
                if (g) parts.push({ inlineData: { data: g, mimeType: 'image/png' } });
            });
            parts.push({ inlineData: { data: this.modelImage!, mimeType: 'image/png' } });
            parts.push({ text: basePrompt });

            const ai = new GoogleGenAI({apiKey: this.getApiKey()});
            const genResponse = await ai.models.generateContent({
                model: 'gemini-3.1-flash-image-preview',
                contents: { parts },
                config: { 
                    responseModalities: [Modality.IMAGE],
                    imageConfig: {
                        imageSize: '1K'
                    }
                },
            });
            
            if (!this.isRunning) return;
            const imagePart = genResponse.candidates?.[0]?.content?.parts.find(p => p.inlineData);
            if (!imagePart?.inlineData) throw new Error("No image data in response.");
            const imageUrl = `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
            
            this.results[jobIndex] = { 
                ...result, 
                status: 'done', 
                imageUrl
            };

            if (this.autoDownloadEnabled) {
                downloadFile(imageUrl, `pose_selfie_${jobIndex + 1}.png`);
            }

        } catch (e: any) {
            console.error(`Error generating pose ${jobIndex}:`, e);
            this.results[jobIndex] = { ...this.results[jobIndex], status: 'error', errorMessage: e.message };
        } finally {
            if (this.isRunning) {
                completedJobs++;
                const progress = (completedJobs / jobs.length) * 100;
                this.progressBar.style.width = `${progress}%`;
                this.statusEl.innerText = `Generating... (${completedJobs}/${jobs.length})`;
                this.render();
            }
        }
    };

    for (let i = 0; i < jobs.length; i += this.concurrency) {
        if (!this.isRunning) break;
        const chunk = jobs.slice(i, i + this.concurrency);
        await Promise.all(chunk.map(jobIndex => runJob(jobIndex)));
    }
    
    this.statusEl.innerText = 'Selfie Generation complete!';
    this.isRunning = false;
    this.generateButton.disabled = false;
    this.albumActions.style.display = 'flex';
    await delay(1500);
    this.progressWrapper.style.display = 'none';
  },

  render() {
    this.outputGrid.innerHTML = '';
    this.results.forEach((result, index) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'video-result-item';
        let contentHTML = '';

        const downloadIcon = `<svg xmlns="http://www.w3.org/2000/svg" height="20px" viewBox="0 0 24 24" width="20px" fill="currentColor"><path d="M0 0h24v24H0V0z" fill="none"/><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>`;
        const previewIcon = `<svg xmlns="http://www.w3.org/2000/svg" height="20px" viewBox="0 0 24 24" width="20px" fill="currentColor"><path d="M0 0h24v24H0V0z" fill="none"/><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5C21.27 7.61 17 4.5 12 4.5zm0 10c-2.48 0-4.5-2.02-4.5-4.5S9.52 5.5 12 5.5s4.5 2.02 4.5 4.5-2.02 4.5-4.5 4.5zm0-7C10.62 7.5 9.5 8.62 9.5 10s1.12 2.5 2.5 2.5 2.5-1.12 2.5-2.5S13.38 7.5 12 7.5z"/></svg>`;

        if (result.status === 'pending') {
            wrapper.className = 'video-result-item-pending';
            contentHTML = `<p class="prompt-text">Menunggu...</p>`;
        } else if (result.status === 'error') {
            wrapper.className = 'image-result-item-failed';
            contentHTML = `<strong>Gagal</strong><p>${result.errorMessage || 'Unknown error'}</p>`;
        } else if (result.imageUrl) {
            contentHTML += `<div style="position: relative;">
                              <img src="${result.imageUrl}" alt="${result.prompt}" style="width: 100%; display: block;">`;

            if (result.status === 'done') {
                contentHTML += `<div class="productshot-result-item-overlay">
                                  <button class="icon-button" data-action="preview" data-index="${index}" title="Preview">${previewIcon}</button>
                                  <button class="icon-button" data-action="download" data-index="${index}" title="Download">${downloadIcon}</button>
                                </div>`;
            }
            contentHTML += `</div>`;
        }
        wrapper.innerHTML = contentHTML;
        this.outputGrid.appendChild(wrapper);
    });
  },

  handleGridClick(e: MouseEvent) {
    const button = (e.target as HTMLElement).closest('button.icon-button');
    if (!button) return;

    const htmlButton = button as HTMLButtonElement;
    const action = htmlButton.dataset.action;
    const index = parseInt(htmlButton.dataset.index!, 10);
    const result = this.results[index];
    
    if (result) {
        if (action === 'preview' && result.imageUrl) {
            this.showPreviewModal(result.imageUrl);
        } else if (action === 'download' && result.imageUrl) {
            downloadFile(result.imageUrl, `pose_selfie_${index + 1}.png`);
        }
    }
  },

  async downloadAll() {
    this.downloadAllButton.disabled = true;
    const span = this.downloadAllButton.querySelector('span')!;
    const originalText = span.innerText;
    let downloadedCount = 0;
    const successfulCount = this.results.filter(r => r.status === 'done').length;

    for(const [index, result] of this.results.entries()) {
        if (result.status === 'done' && result.imageUrl) {
            downloadedCount++;
            span.innerText = `Downloading ${downloadedCount}/${successfulCount}...`;
            downloadFile(result.imageUrl, `pose_selfie_${index + 1}.png`);
            await delay(300);
        }
    }
    span.innerText = originalText;
    this.downloadAllButton.disabled = false;
  }
};