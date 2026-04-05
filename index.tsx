/* tslint:disable */
/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { setupDragAndDrop } from './utils/helpers.js';
import { ImageGenerator } from './components/ImageGenerator.js';
import { ImageEditor } from './components/ImageEditor.js';
import { VideoGenerator } from './components/VideoGenerator.js';
import { ProductShotPro } from './components/ProductShotPro.js';
import { PoseGenerator } from './components/PoseGenerator.js';
import { PoseBoneka } from './components/PoseBoneka.js';
import { PoseGanci } from './components/PoseGanci.js';
import { PoseSelfie } from './components/PoseSelfie.js';
import { PoseTreadmill } from './components/PoseTreadmill.js';
import { BatchEditor } from './components/BatchEditor.js';

// === DOM Elements ===
// Card Toggles
const showImageGenButton = document.querySelector('#show-image-gen-button') as HTMLButtonElement;
const showImageEditButton = document.querySelector('#show-image-edit-button') as HTMLButtonElement;
const showVideoGenButton = document.querySelector('#show-video-gen-button') as HTMLButtonElement;
const showProductShotButton = document.querySelector('#show-product-shot-button') as HTMLButtonElement;
const showPoseGeneratorButton = document.querySelector('#show-pose-generator-button') as HTMLButtonElement;
const showPoseBonekaButton = document.querySelector('#show-pose-boneka-button') as HTMLButtonElement;
const showPoseGanciButton = document.querySelector('#show-pose-ganci-button') as HTMLButtonElement;
const showPoseSelfieButton = document.querySelector('#show-pose-selfie-button') as HTMLButtonElement;
const showPoseTreadmillButton = document.querySelector('#show-pose-treadmill-button') as HTMLButtonElement;
const showBatchEditButton = document.querySelector('#show-batch-edit-button') as HTMLButtonElement;
const estesSoloLordCard = document.querySelector('#estes-sololord-card') as HTMLDivElement;
const nanalinglungCard = document.querySelector('#nanalinglung-card') as HTMLDivElement;
const fannyDaratCard = document.querySelector('#fanny-darat-card') as HTMLDivElement;
const productShotProCard = document.querySelector('#productshot-pro-card') as HTMLDivElement;
const poseGeneratorCard = document.querySelector('#pose-generator-card') as HTMLDivElement;
const poseBonekaCard = document.querySelector('#pose-boneka-card') as HTMLDivElement;
const poseGanciCard = document.querySelector('#pose-ganci-card') as HTMLDivElement;
const poseSelfieCard = document.querySelector('#pose-selfie-card') as HTMLDivElement;
const poseTreadmillCard = document.querySelector('#pose-treadmill-card') as HTMLDivElement;
const batchEditorCard = document.querySelector('#batch-editor-card') as HTMLDivElement;
// Image Preview Modal
const imagePreviewModal = document.querySelector('#image-preview-modal') as HTMLDivElement;
const modalPreviewImage = document.querySelector('#modal-preview-image') as HTMLImageElement;
const modalPreviewCloseButton = document.querySelector('#modal-preview-close-button') as HTMLButtonElement;
// API Key Modal
const showApiKeyModalButton = document.querySelector('#show-api-key-modal-button') as HTMLButtonElement;
const apiKeyModal = document.querySelector('#api-key-modal') as HTMLDivElement;
const apiKeyModalCloseButton = document.querySelector('#api-key-modal-close-button') as HTMLButtonElement;
const premiumApiKeyInput = document.querySelector('#premium-api-key-input') as HTMLInputElement;
const saveApiKeyButton = document.querySelector('#save-api-key-button') as HTMLButtonElement;
const clearApiKeyButton = document.querySelector('#clear-api-key-button') as HTMLButtonElement;
const apiKeyStatusIndicator = document.querySelector('#api-key-status-indicator') as HTMLSpanElement;
const apiKeyModalStatus = document.querySelector('#api-key-modal-status') as HTMLParagraphElement;

// === State ===
let premiumApiKey: string | null = null;

// === API Key Management ===
function getApiKey(): string {
  return premiumApiKey || (process.env.API_KEY as string);
}

function updateApiKeyStatusUI() {
  if (apiKeyStatusIndicator) {
    if (premiumApiKey) {
      apiKeyStatusIndicator.classList.add('active');
    } else {
      apiKeyStatusIndicator.classList.remove('active');
    }
  }
}

function saveApiKey() {
  const newKey = premiumApiKeyInput.value.trim();
  if (newKey) {
    premiumApiKey = newKey;
    localStorage.setItem('premiumApiKey', newKey);
    apiKeyModalStatus.innerText = 'API Key saved successfully!';
    updateApiKeyStatusUI();
    setTimeout(() => {
      hideApiKeyModal();
      apiKeyModalStatus.innerText = '';
    }, 1500);
  } else {
    apiKeyModalStatus.innerText = 'Please enter a valid API Key.';
  }
}

function clearApiKey() {
  premiumApiKey = null;
  localStorage.removeItem('premiumApiKey');
  premiumApiKeyInput.value = '';
  apiKeyModalStatus.innerText = 'API Key cleared.';
  updateApiKeyStatusUI();
}

function showApiKeyModal() {
  if (apiKeyModal) {
    apiKeyModal.style.display = 'flex';
  }
}

function hideApiKeyModal() {
  if (apiKeyModal) {
    apiKeyModal.style.display = 'none';
  }
}

// === Image Preview Modal Logic ===
function showPreviewModal(imageUrl: string | null) {
  if (imagePreviewModal && modalPreviewImage && imageUrl) {
    modalPreviewImage.src = imageUrl;
    imagePreviewModal.style.display = 'flex';
  }
}

function hidePreviewModal() {
  if (imagePreviewModal) {
    imagePreviewModal.style.display = 'none';
    modalPreviewImage.src = '#';
  }
}

// Card Visibility Logic
function showGeneratorCard(cardToShow: 'imageGen' | 'imageEdit' | 'videoGen' | 'productShotPro' | 'poseGenerator' | 'poseBoneka' | 'poseGanci' | 'poseSelfie' | 'poseTreadmill' | 'batchEdit') {
  // Hide all cards
  if (estesSoloLordCard) estesSoloLordCard.style.display = 'none';
  if (nanalinglungCard) nanalinglungCard.style.display = 'none';
  if (fannyDaratCard) fannyDaratCard.style.display = 'none';
  if (productShotProCard) productShotProCard.style.display = 'none';
  if (poseGeneratorCard) poseGeneratorCard.style.display = 'none';
  if (poseBonekaCard) poseBonekaCard.style.display = 'none';
  if (poseGanciCard) poseGanciCard.style.display = 'none';
  if (poseSelfieCard) poseSelfieCard.style.display = 'none';
  if (poseTreadmillCard) poseTreadmillCard.style.display = 'none';
  if (batchEditorCard) batchEditorCard.style.display = 'none';

  // Remove active class from all buttons
  if (showImageGenButton) showImageGenButton.classList.remove('active');
  if (showImageEditButton) showImageEditButton.classList.remove('active');
  if (showVideoGenButton) showVideoGenButton.classList.remove('active');
  if (showProductShotButton) showProductShotButton.classList.remove('active');
  if (showPoseGeneratorButton) showPoseGeneratorButton.classList.remove('active');
  if (showPoseBonekaButton) showPoseBonekaButton.classList.remove('active');
  if (showPoseGanciButton) showPoseGanciButton.classList.remove('active');
  if (showPoseSelfieButton) showPoseSelfieButton.classList.remove('active');
  if (showPoseTreadmillButton) showPoseTreadmillButton.classList.remove('active');
  if (showBatchEditButton) showBatchEditButton.classList.remove('active');

  // Show the selected card and activate its button
  if (cardToShow === 'imageGen') {
    if (estesSoloLordCard) estesSoloLordCard.style.display = 'block';
    if (showImageGenButton) showImageGenButton.classList.add('active');
  } else if (cardToShow === 'imageEdit') {
    if (nanalinglungCard) nanalinglungCard.style.display = 'block';
    if (showImageEditButton) showImageEditButton.classList.add('active');
  } else if (cardToShow === 'videoGen') {
    if (fannyDaratCard) fannyDaratCard.style.display = 'block';
    if (showVideoGenButton) showVideoGenButton.classList.add('active');
  } else if (cardToShow === 'productShotPro') {
    if (productShotProCard) productShotProCard.style.display = 'block';
    if (showProductShotButton) showProductShotButton.classList.add('active');
  } else if (cardToShow === 'poseGenerator') {
    if (poseGeneratorCard) poseGeneratorCard.style.display = 'block';
    if (showPoseGeneratorButton) showPoseGeneratorButton.classList.add('active');
  } else if (cardToShow === 'poseBoneka') {
    if (poseBonekaCard) poseBonekaCard.style.display = 'block';
    if (showPoseBonekaButton) showPoseBonekaButton.classList.add('active');
  } else if (cardToShow === 'poseGanci') {
    if (poseGanciCard) poseGanciCard.style.display = 'block';
    if (showPoseGanciButton) showPoseGanciButton.classList.add('active');
  } else if (cardToShow === 'poseSelfie') {
    if (poseSelfieCard) poseSelfieCard.style.display = 'block';
    if (showPoseSelfieButton) showPoseSelfieButton.classList.add('active');
  } else if (cardToShow === 'poseTreadmill') {
    if (poseTreadmillCard) poseTreadmillCard.style.display = 'block';
    if (showPoseTreadmillButton) showPoseTreadmillButton.classList.add('active');
  } else if (cardToShow === 'batchEdit') {
    if (batchEditorCard) batchEditorCard.style.display = 'block';
    if (showBatchEditButton) showBatchEditButton.classList.add('active');
  }
}

// === Component Interaction Logic ===
function sendEditedImageToVideo(imageUrl: string) {
    if (!imageUrl) {
        VideoGenerator.updateStatus('No edited image available to send.');
        return;
    }

    try {
        // Switch to the video card and scroll to it
        showGeneratorCard('videoGen');
        fannyDaratCard?.scrollIntoView({ behavior: 'smooth', block: 'start' });

        // Call a method on the VideoGenerator component to handle the image
        VideoGenerator.loadImageFromEditor(imageUrl);
    } catch (error) {
        console.error('Failed to send image to video generator:', error);
        VideoGenerator.updateStatus('Error: Could not load image from editor.');
    }
}


// === Initial Setup ===
document.addEventListener('DOMContentLoaded', () => {
  // Load API Key from local storage
  premiumApiKey = localStorage.getItem('premiumApiKey');
  if (premiumApiKey) {
    premiumApiKeyInput.value = premiumApiKey;
  }
  updateApiKeyStatusUI();

  // Initialize all components and pass dependencies
  ImageGenerator.init({ getApiKey, showPreviewModal });
  ImageEditor.init({ getApiKey, showPreviewModal, onSendToVideo: sendEditedImageToVideo });
  VideoGenerator.init({ getApiKey });
  ProductShotPro.init({ getApiKey, showPreviewModal });
  PoseGenerator.init({ getApiKey, showPreviewModal });
  PoseBoneka.init({ getApiKey, showPreviewModal });
  PoseGanci.init({ getApiKey, showPreviewModal });
  PoseSelfie.init({ getApiKey, showPreviewModal });
  PoseTreadmill.init({ getApiKey, showPreviewModal });
  BatchEditor.init({ getApiKey, showPreviewModal });
  
  // Add listeners for card toggles
  showImageGenButton?.addEventListener('click', () => showGeneratorCard('imageGen'));
  showImageEditButton?.addEventListener('click', () => showGeneratorCard('imageEdit'));
  showVideoGenButton?.addEventListener('click', () => showGeneratorCard('videoGen'));
  showProductShotButton?.addEventListener('click', () => showGeneratorCard('productShotPro'));
  showPoseGeneratorButton?.addEventListener('click', () => showGeneratorCard('poseGenerator'));
  showPoseBonekaButton?.addEventListener('click', () => showGeneratorCard('poseBoneka'));
  showPoseGanciButton?.addEventListener('click', () => showGeneratorCard('poseGanci'));
  showPoseSelfieButton?.addEventListener('click', () => showGeneratorCard('poseSelfie'));
  showPoseTreadmillButton?.addEventListener('click', () => showGeneratorCard('poseTreadmill'));
  showBatchEditButton?.addEventListener('click', () => showGeneratorCard('batchEdit'));

  // Set initial card visibility
  showGeneratorCard('imageGen');

  // Add listeners for preview modal
  modalPreviewCloseButton?.addEventListener('click', hidePreviewModal);
  imagePreviewModal?.addEventListener('click', (e) => {
    if (e.target === imagePreviewModal) {
      hidePreviewModal();
    }
  });

  // Add listeners for API Key Modal
  showApiKeyModalButton?.addEventListener('click', showApiKeyModal);
  apiKeyModalCloseButton?.addEventListener('click', hideApiKeyModal);
  saveApiKeyButton?.addEventListener('click', saveApiKey);
  clearApiKeyButton?.addEventListener('click', clearApiKey);
  apiKeyModal?.addEventListener('click', (e) => {
    if (e.target === apiKeyModal) {
      hideApiKeyModal();
    }
  });
});