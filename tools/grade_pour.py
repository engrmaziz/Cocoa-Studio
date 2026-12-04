import numpy as np
from PIL import Image
def grade(im):
    """soften the pool's bright reflection: roll off highlights, keep them warm (no grey cast)"""
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255
    l = a.max(2, keepdims=True)
    hi = np.clip((l - 0.62) / 0.38, 0, 1) ** 1.3
    a = a * (1 - 0.30 * hi) * np.array([1.0, 0.985, 0.95]) ** hi
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
if __name__ == "__main__":
    im = Image.open("blender/renders/pour3_wide_1280/f0057.jpg"); w = Image.new("RGB", (1280, 360))
    w.paste(im.resize((640, 360)), (0, 0)); w.paste(grade(im).resize((640, 360)), (640, 0)); w.save("logs/grade_cmp2.jpg")
