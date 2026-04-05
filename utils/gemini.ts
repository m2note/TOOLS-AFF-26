/* tslint:disable */
/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {GenerateContentResponse, GenerateVideosParameters, GoogleGenAI, Modality} from '@google/genai';
import { delay } from './helpers.js';

export async function generateVideoContent(
    prompt: string,
    imageBytes: string,
    aspectRatio: string,
    model: string,
    getApiKey: () => string,
    updateStatus: (message: string, step?: number) => void
): Promise<string> {
  const ai = new GoogleGenAI({apiKey: getApiKey()});

  // Ensure we use the latest Veo model name if a generic one was passed
  const modelName = model.includes('veo') ? 'veo-3.1-fast-generate-preview' : model;

  const config: GenerateVideosParameters = {
    model: modelName,
    prompt,
    config: {
      numberOfVideos: 1,
      aspectRatio: aspectRatio as any,
    },
  };

  if (imageBytes) {
    config.image = {
      imageBytes,
      mimeType: 'image/png', // Assuming PNG, adjust if needed
    };
  }

  let operation = await ai.models.generateVideos(config);

  let messageIndex = 0;
  const loadingMessages = [
    'Warming up the generative engines...',
    'Composing the video sequence...',
    'Rendering the first frames...',
    'Adding final touches...',
    'Almost there, polishing the pixels...',
  ];
  while (!operation.done) {
    updateStatus(loadingMessages[messageIndex % loadingMessages.length], messageIndex);
    messageIndex++;
    await delay(10000);
    operation = await ai.operations.getVideosOperation({operation: operation});
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) {
    throw new Error('No videos were generated. The prompt may have been blocked or failed.');
  }

  const res = await fetch(`${downloadLink}&key=${getApiKey()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch video: ${res.status} ${res.statusText}`);
  }

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function generateImageEditContent(
    prompt: string,
    imageBytes1: string,
    imageBytes2: string,
    maskBytes: string | null,
    getApiKey: () => string
): Promise<GenerateContentResponse> {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });
    const parts = [];

    // Add the second image (overlay) FIRST, if it exists.
    if (imageBytes2) {
        parts.push({
            inlineData: {
                data: imageBytes2,
                mimeType: 'image/png',
            },
        });
    }

    // Add the mask image, if it exists.
    if (maskBytes) {
        parts.push({
            inlineData: {
                data: maskBytes,
                mimeType: 'image/png',
            },
        });
    }

    // Add the first image (base) SECOND. The API uses the last image as the base
    // for aspect ratio and canvas size. This ensures Image 1 is the base.
    if (imageBytes1) {
        parts.push({
            inlineData: {
                data: imageBytes1,
                mimeType: 'image/png',
            },
        });
    }

    if (parts.length === 0) {
        throw new Error("No source image provided.");
    }

    // Add the text prompt at the very end with explicit instructions.
    const finalPrompt = `Apply the following edit to the image and output only the resulting image, with no accompanying text: ${prompt}`;
    parts.push({ text: finalPrompt });

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-image-preview',
      contents: { parts },
      config: {
          responseModalities: [Modality.IMAGE],
      },
    });
    return response;
}

export async function generateImageContent(
    prompt: string,
    aspectRatio: string,
    model: string,
    outputMimeType: 'image/png' | 'image/jpeg',
    getApiKey: () => string
): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });

    // Use gemini-3.1-flash-image-preview for generation as per guidelines
    const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-image-preview',
        contents: { parts: [{ text: prompt }] },
        config: {
          imageConfig: {
              aspectRatio: aspectRatio as any,
              imageSize: '1K'
          }
        },
    });

    let base64Image = '';
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        base64Image = part.inlineData.data;
        break;
      }
    }

    if (!base64Image) {
        throw new Error("No images were generated. The prompt may have been blocked.");
    }

    return base64Image;
}

export async function enhancePromptWithAI(userPrompt: string, getApiKey: () => string) {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });
    const systemInstruction = `You are a prompt enhancement assistant for a video generation AI. Your task is to take a user's prompt, translate it to clear, descriptive English if it isn't already, and enrich it with vivid details. After enhancing the user's prompt, you MUST append the following text exactly as written: ' --neg Ugly, Deformed, Bad Anatomy, Extra Fingers, Motion Blur, Low Quality, Object Merging'. The final total output (enhanced prompt + negative prompt text) MUST NOT exceed 500 characters. Be concise but impactful. Only return the final prompt string.`;

    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: userPrompt,
        config: {
            systemInstruction: systemInstruction,
        },
    });
    
    return response.text.trim();
}

export async function generateStyledImage(base64Image: string, prompt: string, getApiKey: () => string): Promise<GenerateContentResponse> {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });
    const finalPrompt = `${prompt}. Output only the resulting image with no accompanying text.`;
    
    const parts = [
        { inlineData: { data: base64Image, mimeType: 'image/png' } },
        { text: finalPrompt }
    ];

    return await ai.models.generateContent({
        model: 'gemini-3.1-flash-image-preview',
        contents: { parts },
        config: {
            responseModalities: [Modality.IMAGE],
        },
    });
}