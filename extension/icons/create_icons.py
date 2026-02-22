#!/usr/bin/env python3
"""
Simple script to create placeholder icon files for the Chrome extension.
Creates three PNG files with purple gradient backgrounds.
"""

from PIL import Image, ImageDraw
import os

def create_icon(size, filename):
    """Create a simple purple icon"""
    # Create image with purple color
    img = Image.new('RGB', (size, size), color='#667eea')
    
    # Save the image
    img.save(filename)
    print(f"Created {filename} ({size}x{size})")

def main():
    # Get the directory where this script is located
    script_dir = os.path.dirname(os.path.abspath(__file__))
    
    # Create icons in three sizes
    create_icon(16, os.path.join(script_dir, 'icon16.png'))
    create_icon(48, os.path.join(script_dir, 'icon48.png'))
    create_icon(128, os.path.join(script_dir, 'icon128.png'))
    
    print("\n✅ All icon files created successfully!")
    print("Note: These are simple placeholder icons.")
    print("See ICON_INSTRUCTIONS.txt for better icon creation methods.")

if __name__ == '__main__':
    try:
        main()
    except ImportError:
        print("⚠️  PIL/Pillow not installed.")
        print("\nTo install: pip install Pillow")
        print("\nOr follow instructions in ICON_INSTRUCTIONS.txt")
        print("to create icons using online tools or image editors.")
