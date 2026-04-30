# Draw Image Skill

Generate images using the EasyClaw Image API.

## Description
This skill allows you to generate images from text prompts using the configured EasyClaw image generation model (Gemini/Flux/etc via API).

## Usage

### Trigger Phrases
- "Draw a picture of [prompt]"
- "Generate an image of [prompt]"
- "Create an image showing [prompt]"
- "画一张[prompt]的图"

### Parameters
- `prompt`: The text description of the image to generate.
- `size`: (Optional) Image resolution. Supported: `1024x1024` (default), `1024x1792` (portrait), `1792x1024` (landscape), `2K`, `4K`.

### Examples

**Basic Usage:**
> "Draw a picture of a futuristic city at sunset."

**Specific Size:**
> "Generate a portrait image of a cat in a spacesuit, size 1024x1792."

**Chinese Prompt:**
> "画一张中国山水画，风格古朴，尺寸 1792x1024。"

## Implementation Details
- Script: `scripts/generate_image.py`
- Output: Images are saved to `outputs/` directory.
- API: Uses `deepv-easyclaw` provider configuration from `~/.openclaw/openclaw.json`.

## Requirements
- Python 3.6+
- `requests` library
- Valid API key in `~/.openclaw/openclaw.json`
