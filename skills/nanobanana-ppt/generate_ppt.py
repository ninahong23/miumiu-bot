#!/usr/bin/env python3
"""
PPT Generator - Generate PPT slide images using EasyClaw Image API.

This script generates PPT slide images based on a slide plan and style template,
then creates an HTML viewer for playback.
"""

import argparse
import base64
import json
import os
import shutil
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

import requests


# =============================================================================
# Constants
# =============================================================================

DEFAULT_RESOLUTION = "2K"
DEFAULT_TEMPLATE_PATH = "templates/viewer.html"
OUTPUT_BASE_DIR = "outputs"
DEFAULT_KEEP_LAST = 3  # Keep last 3 outputs by default

# Style template markers
TEMPLATE_START_MARKER = "## "
TEMPLATE_END_MARKER = "## "


# =============================================================================
# Style Template
# =============================================================================

def load_style_template(style_path: str) -> str:
    """
    Load and parse style template file.

    Args:
        style_path: Path to the style template markdown file.

    Returns:
        Extracted base prompt template string.
    """
    with open(style_path, "r", encoding="utf-8") as f:
        content = f.read()

    # Extract base prompt template section
    start_marker = "## "
    end_marker = "## "

    start_idx = content.find(start_marker)
    end_idx = content.find(end_marker, start_idx + len(start_marker))

    if start_idx == -1 or end_idx == -1:
        print("Warning: Could not parse style template, using full content")
        return content

    return content[start_idx + len(start_marker):end_idx].strip()


# =============================================================================
# Prompt Generation
# =============================================================================

def generate_prompt(
    style_template: str,
    page_type: str,
    content_text: str,
    slide_number: int,
    total_slides: int,
    template_ref: Optional[Dict[str, str]] = None,
    font_style: Optional[str] = None,
) -> str:
    """
    Generate a prompt for a single slide.

    Args:
        style_template: Base style template text.
        page_type: Type of page (cover, data, content).
        content_text: Text content for the slide.
        slide_number: Current slide number (1-indexed).
        total_slides: Total number of slides.
        template_ref: Optional template reference with path, name, and keywords.
        font_style: Optional user-defined font style description.

    Returns:
        Complete prompt string for image generation.
    """
    prompt_parts = []

    # Add font style instruction if provided
    if font_style:
        prompt_parts.append(f"""FONT STYLE REQUIREMENT:
All text in this slide MUST use the following font style:
{font_style}

Apply this font style to:
- Titles and headings
- Body text and paragraphs
- Labels and captions
- All Chinese and English text

""")

    # Add template reference style if provided
    if template_ref:
        # First slide (cover): exactly replicate template
        if slide_number == 1:
            prompt_parts.append(f"""❗ CRITICAL STYLE REQUIREMENT ❗
You MUST EXACTLY REPLICATE the visual style of the reference template image provided above.

Template name: "{template_ref['name']}"
Key characteristics: {template_ref['keywords']}

COPY PRECISELY:
✓ Exact color palette, gradients, and color temperature
✓ Identical typography style, font weights, and text hierarchy
✓ Same background treatment, textures, and patterns
✓ Matching graphic elements, icons, and decorative shapes
✓ Identical spatial layout and composition rules
✓ Same lighting, shadows, and depth effects
✓ Matching overall mood and aesthetic direction

The reference image above shows the EXACT style you must reproduce.
Do NOT deviate from the reference template's visual language.

""")
        # Subsequent slides: inherit color/style, create new layouts
        else:
            prompt_parts.append(f"""❗ STYLE CONSISTENCY REQUIREMENT ❗
Use the reference image (first slide) as your PRIMARY STYLE GUIDE.

What you MUST KEEP EXACTLY THE SAME:
✓ EXACT SAME color palette (do not create new colors!)
✓ EXACT SAME color temperature and saturation levels
✓ EXACT SAME visual mood and atmosphere
✓ EXACT SAME typography style, font weights, and text hierarchy
✓ EXACT SAME graphic style (flat/3D, minimalist/detailed)
✓ EXACT SAME lighting direction, shadows, and depth treatment
✓ EXACT SAME background style (gradients, textures, patterns)

CRITICAL: This slide MUST look like it's from the SAME presentation as the reference.
Someone should NOT be able to tell this is a different slide by looking at colors/style alone.

What you CAN adapt for this content:
✓ Layout structure and content organization
✓ Position of text and graphics (but keep same style)
✓ Icons and illustrations (but match the reference's graphic style)
✓ Data visualization format (but use reference's color palette)

FORBIDDEN:
✗ DO NOT introduce new colors not present in reference
✗ DO NOT change the visual style or mood
✗ DO NOT create a different aesthetic
✗ DO NOT make it look like a new presentation

Design Goal: Same style, different layout.

""")

    # Add base style template
    prompt_parts.append(style_template)
    prompt_parts.append("\n\n")

    # Determine page type based on slide position or explicit type
    is_cover = page_type == "cover" or slide_number == 1
    is_data = page_type == "data" or slide_number == total_slides

    if is_cover:
        if template_ref:
            prompt_parts.append(
                f"""❗ COVER PAGE REQUIREMENT ❗
EXACTLY REPLICATE the cover page layout from the reference template image.

MANDATORY ELEMENTS:
✓ COPY the exact title placement and hierarchy from reference
✓ REPLICATE the exact background composition and depth
✓ MATCH the exact decorative elements and their positions
✓ USE the same visual weight and emphasis as reference
✓ PRESERVE the exact spacing and margins from reference

Display this text using the reference template's cover layout:

{content_text}

DO NOT create a new design. COPY the reference template's cover page EXACTLY."""
            )
        else:
            prompt_parts.append(
                f"""Please generate a cover page based on visual balance aesthetics.
Place a large complex 3D glass object in the center, overlaid with bold text:

{content_text}

Background with extended aurora waves."""
            )
    elif is_data:
        if template_ref:
            prompt_parts.append(
                f"""❗ DATA PAGE REQUIREMENT ❗
EXACTLY REPLICATE the data/summary page layout from the reference template image.

MANDATORY ELEMENTS:
✓ COPY the exact data presentation format from reference
✓ REPLICATE the exact chart/graph style and positioning
✓ MATCH the exact visual hierarchy for numbers and labels
✓ USE the same information architecture as reference
✓ PRESERVE the exact layout structure from reference

Display this data using the reference template's data layout:

{content_text}

DO NOT create a new design. COPY the reference template's data page EXACTLY."""
            )
        else:
            prompt_parts.append(
                f"""Please generate a data/summary page using split-screen design.
Left side: typeset the following text.
Right side: floating large glowing 3D data visualization:

{content_text}"""
            )
    else:
        if template_ref:
            prompt_parts.append(
                f"""❗ CONTENT PAGE REQUIREMENT ❗
EXACTLY REPLICATE the content page layout from the reference template image.

MANDATORY ELEMENTS:
✓ COPY the exact content organization structure from reference
✓ REPLICATE the exact bullet point / list styling from reference
✓ MATCH the exact text-to-graphics ratio as reference
✓ USE the same layout grid and alignment as reference
✓ PRESERVE the exact visual rhythm and pacing from reference

Display this content using the reference template's content layout:

{content_text}

DO NOT create a new design. COPY the reference template's content page EXACTLY."""
            )
        else:
            prompt_parts.append(
                f"""Please generate a content page using Bento grid layout.
Organize the following content in modular rounded rectangle containers.
Container material must be frosted glass with blur effect:

{content_text}"""
            )

    return "".join(prompt_parts)


# =============================================================================
# Image Generation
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
            api_key = config.get("models", {}).get("providers", {}).get("deepv-easyclaw", {}).get("apiKey")
            if api_key:
                return api_key
            else:
                sys.exit(1)
    except Exception as e:
        print(f"Error: Could not read OpenClaw config: {e}")
        sys.exit(1)


def generate_slide(
    prompt: str,
    slide_number: int,
    output_dir: str,
    resolution: str = DEFAULT_RESOLUTION,
    template_ref: Optional[Dict[str, str]] = None,
) -> Optional[str]:
    """
    Generate a single PPT slide image using EasyClaw Image API.

    Args:
        prompt: The generation prompt.
        slide_number: Slide number for filename.
        output_dir: Output directory path.
        resolution: Image resolution (2K or 4K).
        template_ref: Optional template reference with path to reference image.

    Returns:
        Path to saved image, or None if generation failed.
    """
    from PIL import Image as PILImage
    import io

    print(f"Generating slide {slide_number}...")

    try:
        api_key = get_api_key()

        # Prepare API payload
        payload = {
            "prompt": prompt,
            "aspect_ratio": "16:9",
            "image_size": resolution,
        }

        # Add reference image if provided (convert to base64)
        if template_ref and template_ref.get("path"):
            try:
                with open(template_ref["path"], "rb") as img_file:
                    img_data = img_file.read()
                    img_base64 = f"data:image/png;base64,{base64.b64encode(img_data).decode('utf-8')}"
                    payload["image_urls"] = [img_base64]
                    print(f"  Loaded template reference: {template_ref['name']}")
            except Exception as e:
                print(f"  Warning: Could not load reference image: {e}")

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

        # Debug: Print response structure
        print(f"  API Response keys: {list(result.keys())}")

        # Extract image from response
        img_data = None
        image_data_url = None

        # Try different response formats
        if result.get("image_url"):
            # EasyClaw format: {"image_url": "data:image/png;base64,..."}
            image_data_url = result["image_url"]
        elif result.get("data"):
            # Alternative format: {"data": {"b64_json": "..."}}
            if result["data"].get("b64_json"):
                image_data_url = result["data"]["b64_json"]
            elif result["data"].get("url"):
                image_data_url = result["data"]["url"]

        if image_data_url:
            # Handle data URL format: data:image/png;base64,xxx
            if image_data_url.startswith("data:image"):
                import re
                match = re.match(r'data:image/[^;]+;base64,(.+)', image_data_url)
                if match:
                    img_data = base64.b64decode(match.group(1))
                    print(f"  Decoded {len(img_data)} bytes from data URL")
                else:
                    print(f"  Slide {slide_number} failed: Invalid data URL format")
                    return None
            elif image_data_url.startswith("http"):
                # Download from URL
                img_response = requests.get(image_data_url, timeout=30)
                img_response.raise_for_status()
                img_data = img_response.content
                print(f"  Downloaded {len(img_data)} bytes from URL")

        if img_data:
            # Save image
            image_path = os.path.join(
                output_dir, "images", f"slide-{slide_number:02d}.png"
            )

            with open(image_path, "wb") as f:
                f.write(img_data)

            print(f"  Slide {slide_number} saved: {image_path}")
            return image_path
        else:
            print(f"  Slide {slide_number} failed: No image data in response")
            print(f"  Response keys: {result.get('data', {}).keys() if result.get('data') else 'No data key'}")
            return None

    except requests.exceptions.RequestException as e:
        print(f"  Slide {slide_number} failed (API error): {e}")
        return None
    except Exception as e:
        print(f"  Slide {slide_number} failed: {e}")
        return None


def generate_slide_with_retry(
    prompt: str,
    slide_number: int,
    output_dir: str,
    resolution: str = DEFAULT_RESOLUTION,
    template_ref: Optional[Dict[str, str]] = None,
    max_retries: int = 4,
) -> Optional[str]:
    """
    Generate a single PPT slide with automatic retry on timeout.

    Args:
        prompt: The generation prompt.
        slide_number: Slide number for filename.
        output_dir: Output directory path.
        resolution: Image resolution (2K or 4K).
        template_ref: Optional template reference.
        max_retries: Maximum retry attempts (default: 4).

    Returns:
        Path to saved image, or None if all retries failed.
    """
    import time

    retry_delays = [5, 10, 20, 30]  # Wait times in seconds

    for attempt in range(1, max_retries + 1):
        try:
            result = generate_slide(prompt, slide_number, output_dir, resolution, template_ref)

            if result:
                # Success
                if attempt > 1:
                    print(f"  ✅ Slide {slide_number} succeeded on attempt {attempt}")
                return result
            else:
                # Failed but no exception (e.g., no image data)
                if attempt < max_retries:
                    delay = retry_delays[min(attempt - 1, len(retry_delays) - 1)]
                    print(f"  ⚠️  Slide {slide_number} failed (attempt {attempt}/{max_retries}), retrying in {delay}s...")
                    time.sleep(delay)
                else:
                    print(f"  ❌ Slide {slide_number} failed after {max_retries} attempts")
                    return None

        except requests.exceptions.Timeout:
            if attempt < max_retries:
                delay = retry_delays[min(attempt - 1, len(retry_delays) - 1)]
                print(f"  ⚠️  Slide {slide_number} timeout (attempt {attempt}/{max_retries}), retrying in {delay}s...")
                time.sleep(delay)
            else:
                print(f"  ❌ Slide {slide_number} timeout after {max_retries} attempts")
                return None

        except requests.exceptions.RequestException as e:
            # Network errors
            if "504" in str(e) or "timeout" in str(e).lower():
                if attempt < max_retries:
                    delay = retry_delays[min(attempt - 1, len(retry_delays) - 1)]
                    print(f"  ⚠️  Slide {slide_number} error ({e}), retrying in {delay}s...")
                    time.sleep(delay)
                else:
                    print(f"  ❌ Slide {slide_number} failed after {max_retries} attempts: {e}")
                    return None
            else:
                # Non-timeout error, don't retry
                print(f"  ❌ Slide {slide_number} failed with non-retryable error: {e}")
                return None

        except Exception as e:
            # Other errors, don't retry
            print(f"  ❌ Slide {slide_number} failed with unexpected error: {e}")
            return None

    return None


# =============================================================================
# Output Generation
# =============================================================================

def generate_viewer_html(
    output_dir: str,
    slide_count: int,
    template_path: str,
) -> str:
    """
    Generate HTML viewer for slides playback.

    Args:
        output_dir: Output directory path.
        slide_count: Total number of slides.
        template_path: Path to HTML template.

    Returns:
        Path to generated HTML file.
    """
    with open(template_path, "r", encoding="utf-8") as f:
        html_template = f.read()

    # Generate image list
    slides_list = [f"'images/slide-{i:02d}.png'" for i in range(1, slide_count + 1)]

    # Replace placeholder
    html_content = html_template.replace(
        "/* IMAGE_LIST_PLACEHOLDER */",
        ",\n            ".join(slides_list),
    )

    html_path = os.path.join(output_dir, "index.html")
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html_content)

    print(f"  Viewer HTML generated: {html_path}")
    return html_path


def save_prompts(output_dir: str, prompts_data: Dict[str, Any]) -> str:
    """
    Save all prompts to JSON file.

    Args:
        output_dir: Output directory path.
        prompts_data: Dictionary containing all prompts and metadata.

    Returns:
        Path to saved JSON file.
    """
    prompts_path = os.path.join(output_dir, "prompts.json")
    with open(prompts_path, "w", encoding="utf-8") as f:
        json.dump(prompts_data, f, ensure_ascii=False, indent=2)
    print(f"  Prompts saved: {prompts_path}")
    return prompts_path


# =============================================================================
# Main Entry Point
# =============================================================================

def create_argument_parser() -> argparse.ArgumentParser:
    """Create and configure argument parser."""
    parser = argparse.ArgumentParser(
        description="PPT Generator - Generate PPT images using EasyClaw API",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Example usage:
  python generate_ppt.py --plan slides_plan.json --style styles/gradient-glass.md --resolution 2K

API Configuration:
  Reads from ~/.openclaw/openclaw.json: models.providers.deepv-easyclaw.apiKey
""",
    )

    parser.add_argument(
        "--plan",
        required=True,
        help="Path to slides plan JSON file (generated by Skill)",
    )
    parser.add_argument(
        "--style",
        required=True,
        help="Path to style template file",
    )
    parser.add_argument(
        "--resolution",
        choices=["2K", "4K"],
        default=DEFAULT_RESOLUTION,
        help=f"Image resolution (default: {DEFAULT_RESOLUTION})",
    )
    parser.add_argument(
        "--output",
        help="Output directory path (default: outputs/TIMESTAMP)",
    )
    parser.add_argument(
        "--template",
        default=DEFAULT_TEMPLATE_PATH,
        help=f"HTML template path (default: {DEFAULT_TEMPLATE_PATH})",
    )
    parser.add_argument(
        "--keep-last",
        type=int,
        default=DEFAULT_KEEP_LAST,
        help=f"Keep last N outputs, delete older ones (default: {DEFAULT_KEEP_LAST}, 0=keep all)",
    )
    parser.add_argument(
        "--template-ref",
        help="Manus template reference (number 1-27 or file path)",
    )
    parser.add_argument(
        "--font-style",
        help="Font style description (e.g., 'rounded cute font', 'futuristic tech', 'calligraphy')",
    )
    parser.add_argument(
        "--auto-open",
        action="store_true",
        help="Automatically open HTML viewer in browser after generation",
    )

    return parser


def get_template_reference(template_ref: Optional[str]) -> Optional[Dict[str, str]]:
    """
    Get template reference information.

    Args:
        template_ref: Template number (1-27) or file path

    Returns:
        Dict with 'path', 'name', 'keywords' or None if not found
    """
    if not template_ref:
        return None

    # If it's a number, convert to template file
    if template_ref.isdigit():
        template_num = int(template_ref)
        if 1 <= template_num <= 27:
            # Find the corresponding template file
            template_dir = Path("styles/manus-templates")
            pattern = f"{template_num:02d}-*.png" if template_num <= 17 else f"{template_num:02d}-*.webp"
            templates = list(template_dir.glob(pattern))
            if templates:
                template_path = str(templates[0])
                template_name = templates[0].stem.split('-', 1)[1]  # Remove number prefix

                # Map template to style keywords (from MANUS_STYLES.md)
                style_keywords = {
                    1: "vintage jazz style, 1920s golden age, black background, art deco",
                    2: "clean whiteboard, tech icons, light blue palette, modern minimalist",
                    3: "watercolor illustration, forest theme, pink purple gradient, fairy tale",
                    4: "warm interior lighting, artistic storytelling, cozy atmosphere",
                    5: "3D isometric, tech blue-green gradient, futuristic flagship product",
                    6: "colorful light effects, magical atmosphere, purple-blue gradient",
                    7: "hand-drawn urban scene, warm tones, city life illustration",
                    8: "art studio scene, easel and canvas, creative workspace",
                    9: "minimalist black-white design, professional business, high-end",
                    10: "vintage retro design, classic layout, nostalgic elegant",
                    11: "watercolor texture, hand-drawn natural, soft artistic",
                    12: "tech blue theme, futuristic design, professional innovation",
                    13: "green eco theme, nature elements, fresh sustainable",
                    14: "purple gradient, dreamy light effects, modern fashion",
                    15: "geometric shapes, abstract art, colorful avant-garde",
                    16: "cartoon illustration, playful colors, cute characters",
                    17: "dark theme, mysterious atmosphere, premium cool",
                    18: "flowing animation, gradient colors, dynamic visual",
                    19: "beige tone, soft texture, warm elegant minimalist",
                    20: "space exploration, sci-fi cosmic scene, futuristic",
                    21: "pure white background, minimal elegant, premium",
                    22: "data visualization, infographic charts, analytical",
                    23: "knowledge map, mind map structure, educational learning",
                    24: "color blocks, geometric collage, creative vibrant",
                    25: "business finance, financial charts, professional data-driven",
                    26: "timeline design, historical narrative, chronological storytelling",
                    27: "future city, tech architecture, futuristic vision innovation",
                }

                return {
                    "path": template_path,
                    "name": template_name,
                    "keywords": style_keywords.get(template_num, "modern professional design"),
                }

    # If it's a file path, use directly
    elif Path(template_ref).exists():
        return {
            "path": template_ref,
            "name": Path(template_ref).stem,
            "keywords": "custom reference style",
        }

    return None


def cleanup_old_outputs(output_base_dir: str, keep_last: int, current_output: str) -> None:
    """
    Clean up old output directories, keeping only the most recent N outputs.

    Args:
        output_base_dir: Base outputs directory (e.g., "outputs")
        keep_last: Number of recent outputs to keep (0 = keep all)
        current_output: Current output directory to exclude from deletion
    """
    if keep_last <= 0:
        print("Auto-cleanup disabled (--keep-last 0)")
        return

    # Get all output directories
    if not os.path.exists(output_base_dir):
        return

    output_dirs = []
    for item in os.listdir(output_base_dir):
        item_path = os.path.join(output_base_dir, item)
        if os.path.isdir(item_path):
            output_dirs.append(item_path)

    # Sort by modification time (newest first)
    output_dirs.sort(key=lambda x: os.path.getmtime(x), reverse=True)

    # Remove current output from the list (it was just created)
    current_output_abs = os.path.abspath(current_output)
    output_dirs = [d for d in output_dirs if os.path.abspath(d) != current_output_abs]

    # Keep only the most recent N outputs
    to_delete = output_dirs[keep_last - 1:] if len(output_dirs) >= keep_last else []

    if to_delete:
        print()
        print("=" * 60)
        print("Auto-cleanup: Removing old outputs")
        print("=" * 60)
        for dir_path in to_delete:
            try:
                dir_name = os.path.basename(dir_path)
                shutil.rmtree(dir_path)
                print(f"  ✓ Deleted: {dir_name}")
            except Exception as e:
                print(f"  ✗ Failed to delete {dir_name}: {e}")
        print(f"Kept {min(keep_last, len(output_dirs) - len(to_delete) + 1)} most recent outputs")
        print("=" * 60)


def main() -> None:
    """Main entry point for PPT generation."""
    # Parse arguments
    parser = create_argument_parser()
    args = parser.parse_args()

    # Load slides plan
    with open(args.plan, "r", encoding="utf-8") as f:
        slides_plan = json.load(f)

    # Load style template
    style_template = load_style_template(args.style)

    # Get template reference if provided
    template_ref = get_template_reference(args.template_ref) if args.template_ref else None

    # Create output directory
    if args.output:
        output_dir = args.output
    else:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        output_dir = f"{OUTPUT_BASE_DIR}/{timestamp}"

    os.makedirs(os.path.join(output_dir, "images"), exist_ok=True)

    # Print configuration
    slides = slides_plan["slides"]
    total_slides = len(slides)

    print("=" * 60)
    print("PPT Generator Started")
    print("=" * 60)
    print(f"Style: {args.style}")
    if template_ref:
        print(f"Template Reference: {template_ref['name']}")
        print(f"Template Path: {template_ref['path']}")
    print(f"Resolution: {args.resolution}")
    print(f"Slides: {total_slides}")
    print(f"Output: {output_dir}")
    print("=" * 60)
    print()

    # Initialize prompts data
    prompts_data: Dict[str, Any] = {
        "metadata": {
            "title": slides_plan.get("title", "Untitled Presentation"),
            "total_slides": total_slides,
            "resolution": args.resolution,
            "style": args.style,
            "template_ref": template_ref['name'] if template_ref else None,
            "generated_at": datetime.now().isoformat(),
        },
        "slides": [],
    }

    # Generate each slide
    first_slide_path = None  # Store first slide for style reference
    compressed_ref_path = None  # Compressed version for subsequent slides

    for slide_info in slides:
        slide_number = slide_info["slide_number"]
        page_type = slide_info.get("page_type", "content")
        content_text = slide_info["content"]

        # Determine reference image:
        # - First slide (cover): use template reference
        # - Subsequent slides: use compressed first slide for color/style consistency
        current_ref = None
        if slide_number == 1 and template_ref:
            # First slide: use template
            current_ref = template_ref
        elif slide_number > 1 and compressed_ref_path and os.path.exists(compressed_ref_path):
            # Subsequent slides: use compressed first slide as style reference
            current_ref = {
                "path": compressed_ref_path,
                "name": "First slide style reference (compressed)",
                "keywords": "color scheme, visual style, design consistency",
            }

        # Generate prompt
        prompt = generate_prompt(
            style_template,
            page_type,
            content_text,
            slide_number,
            total_slides,
            current_ref,
            args.font_style,
        )

        # Generate image
        image_path = generate_slide_with_retry(prompt, slide_number, output_dir, args.resolution, current_ref)

        # Store and compress first slide for subsequent slides
        if slide_number == 1 and image_path:
            first_slide_path = image_path

            # Compress first slide for use as reference
            try:
                from PIL import Image
                compressed_ref_path = os.path.join(output_dir, "images", "slide-01-compressed.jpg")

                img = Image.open(first_slide_path)
                # Resize to 1376x774 (16:9 ratio, target ~200KB)
                # Keep enough detail for AI to extract color/style
                img = img.resize((1376, 774), Image.Resampling.LANCZOS)
                # Save with higher quality to preserve color information
                img.save(compressed_ref_path, "JPEG", quality=85, optimize=True)

                compressed_size = os.path.getsize(compressed_ref_path) / 1024
                print(f"  ✓ Compressed reference created: {compressed_size:.1f} KB")
            except Exception as e:
                print(f"  ⚠️  Could not compress reference image: {e}")
                compressed_ref_path = None
                img = img.resize((1024, 576), Image.Resampling.LANCZOS)
                # Save with quality 70 to reduce file size
                img.save(compressed_ref_path, "JPEG", quality=70, optimize=True)

                compressed_size = os.path.getsize(compressed_ref_path) / 1024
                print(f"  ✓ Compressed reference created: {compressed_size:.1f} KB")
            except Exception as e:
                print(f"  ⚠️  Could not compress reference image: {e}")
                compressed_ref_path = None

        # Record prompt data
        prompts_data["slides"].append({
            "slide_number": slide_number,
            "page_type": page_type,
            "content": content_text,
            "prompt": prompt,
            "image_path": image_path,
        })

        print()

    # Save prompts
    save_prompts(output_dir, prompts_data)

    # Generate viewer HTML
    generate_viewer_html(output_dir, total_slides, args.template)

    # Print completion summary
    print()
    print("=" * 60)
    print("Generation Complete!")
    print("=" * 60)
    print(f"Output directory: {output_dir}")
    print(f"Viewer HTML: {os.path.join(output_dir, 'index.html')}")
    print()

    # List all generated images
    images_dir = os.path.join(output_dir, "images")
    if os.path.exists(images_dir):
        image_files = sorted([f for f in os.listdir(images_dir) if f.endswith('.png')])
        print("Generated slides:")
        for img_file in image_files:
            img_path = os.path.join(images_dir, img_file)
            print(f"  {img_path}")
        print()

        # Save manifest.json for easy access
        manifest = {
            "output_dir": output_dir,
            "total_slides": total_slides,
            "images": [os.path.join(images_dir, f) for f in image_files],
            "viewer_html": os.path.join(output_dir, "index.html"),
            "prompts_json": os.path.join(output_dir, "prompts.json"),
        }
        manifest_path = os.path.join(output_dir, "manifest.json")
        with open(manifest_path, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=2, ensure_ascii=False)
        print(f"Manifest saved: {manifest_path}")
        print()

    print("Open viewer in browser:")
    print(f"  open {os.path.join(output_dir, 'index.html')}")
    print()

    # Auto-open browser if requested
    if args.auto_open:
        try:
            import subprocess
            viewer_html = os.path.join(output_dir, "index.html")
            subprocess.run(["open", viewer_html], check=False)
            print("✓ Browser opened automatically")
            print()
        except Exception as e:
            print(f"Warning: Could not open browser: {e}")
            print()

    # Auto-cleanup old outputs
    cleanup_old_outputs(OUTPUT_BASE_DIR, args.keep_last, output_dir)

    # Auto-cleanup temporary plan file
    # Delete all plan files except _meta.json (skill metadata)
    plan_filename = os.path.basename(args.plan)
    if plan_filename != "_meta.json":
        try:
            os.remove(args.plan)
            print()
            print("=" * 60)
            print(f"Cleaned up temporary plan file: {plan_filename}")
            print("=" * 60)
        except Exception as e:
            print(f"Warning: Could not delete plan file {args.plan}: {e}")


if __name__ == "__main__":
    main()
