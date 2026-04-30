#!/usr/bin/env python3
"""
Draw Image - Generate images using EasyClaw Image API.

This script generates a single image based on a text prompt.
"""

import argparse
import base64
import json
import os
import sys
import time
from datetime import datetime
from typing import Optional

import requests

# =============================================================================
# Configuration
# =============================================================================

DEFAULT_RESOLUTION = "1024x1024"
OUTPUT_DIR = "outputs"

# =============================================================================
# Helper Functions
# =============================================================================

def get_api_key() -> str:
    """
    Get EasyClaw API key from environment.

    Returns:
        API key string.

    Raises:
        SystemExit: If API key is missing.
    """
    # Read from OpenClaw config
    openclaw_config_path = os.path.expanduser("~/.openclaw/openclaw.json")

    if not os.path.exists(openclaw_config_path):
        print("Error: OpenClaw config not found")
        print(f"Expected: {openclaw_config_path}")
        print()
        print("Please run OpenClaw setup first:")
        print("  openclaw onboard")
        sys.exit(1)

    try:
        with open(openclaw_config_path, "r", encoding="utf-8") as f:
            config = json.load(f)
            # Try deepv-easyclaw first (most likely for image gen based on PPT skill)
            api_key = config.get("models", {}).get("providers", {}).get("deepv-easyclaw", {}).get("apiKey")
            if api_key:
                return api_key
            
            # Fallback to other providers if needed (add logic here if specific provider is required)
            sys.exit(1)
    except Exception as e:
        print(f"Error: Could not read OpenClaw config: {e}")
        sys.exit(1)

def generate_image(
    prompt: str,
    output_path: str,
    resolution: str = DEFAULT_RESOLUTION,
) -> Optional[str]:
    """
    Generate a single image using EasyClaw Image API.

    Args:
        prompt: The generation prompt.
        output_path: Path to save the image.
        resolution: Image resolution (e.g., "1024x1024").

    Returns:
        Path to saved image, or None if generation failed.
    """
    print(f"Generating image for prompt: '{prompt}'...")

    try:
        api_key = get_api_key()

        # Prepare API payload
        # Note: The PPT script used "2K"/"4K" mapped to specific sizes, 
        # but the API might accept WxH or specific enum strings.
        # Let's support standard sizes.
        
        payload = {
            "prompt": prompt,
            "aspect_ratio": "1:1", # Default to square for now unless resolution implies otherwise
        }

        # Parse resolution to aspect ratio if possible
        if resolution == "1024x1024":
            payload["aspect_ratio"] = "1:1"
            # payload["image_size"] = "1024x1024" # May not be supported
        elif resolution == "1024x1792": # 9:16
             payload["aspect_ratio"] = "9:16"
             # payload["image_size"] = "1024x1792"
        elif resolution == "1792x1024": # 16:9
             payload["aspect_ratio"] = "16:9"
             # payload["image_size"] = "1792x1024"
        elif resolution == "2K":
             payload["aspect_ratio"] = "16:9"
             payload["image_size"] = "2K"
        elif resolution == "4K":
             payload["aspect_ratio"] = "16:9"
             payload["image_size"] = "4K"


        # Call EasyClaw API
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }

        response = requests.post(
            "https://api.easyclaw.work/api/v1/images/generate",
            headers=headers,
            json=payload,
            timeout=120
        )

        response.raise_for_status()
        result = response.json()

        # Extract image
        image_data_url = None
        img_data = None

        if result.get("image_url"):
            image_data_url = result["image_url"]
        elif result.get("data"):
             if result["data"].get("b64_json"):
                image_data_url = result["data"]["b64_json"]
             elif result["data"].get("url"):
                image_data_url = result["data"]["url"]

        if image_data_url:
            if image_data_url.startswith("data:image"):
                import re
                match = re.match(r'data:image/[^;]+;base64,(.+)', image_data_url)
                if match:
                    img_data = base64.b64decode(match.group(1))
            elif image_data_url.startswith("http"):
                img_response = requests.get(image_data_url, timeout=30)
                img_response.raise_for_status()
                img_data = img_response.content

        if img_data:
            # Ensure directory exists
            os.makedirs(os.path.dirname(output_path), exist_ok=True)
            
            with open(output_path, "wb") as f:
                f.write(img_data)
            
            print(f"Image saved to: {output_path}")
            return output_path
        else:
            print("Error: No image data received from API.")
            return None

    except Exception as e:
        print(f"Error generating image: {e}")
        return None

def main():
    parser = argparse.ArgumentParser(description="Generate images using EasyClaw API")
    parser.add_argument("prompt", help="Text prompt for image generation")
    parser.add_argument("--output", help="Output file path (default: auto-generated in outputs/)")
    parser.add_argument("--size", default="1024x1024", choices=["1024x1024", "1024x1792", "1792x1024", "2K", "4K"], help="Image size/resolution")
    
    args = parser.parse_args()

    # Determine output path
    if args.output:
        output_path = args.output
    else:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"image_{timestamp}.png"
        output_path = os.path.join(os.path.dirname(__file__), "..", OUTPUT_DIR, filename)

    generate_image(args.prompt, output_path, args.size)

if __name__ == "__main__":
    main()
