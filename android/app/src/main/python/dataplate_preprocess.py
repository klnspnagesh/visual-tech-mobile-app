import base64
import json
from io import BytesIO
from PIL import Image, ImageEnhance, ImageFilter, ImageOps


def preprocess(base64_str):
    try:
        data = base64.b64decode(base64_str)
        img = Image.open(BytesIO(data)).convert('RGB')

        # Cap resolution — ML Kit accuracy doesn't improve past ~3000px
        max_dim = 3000
        w, h = img.size
        if max(w, h) > max_dim:
            scale = max_dim / max(w, h)
            img = img.resize((int(w * scale), int(h * scale)), Image.LANCZOS)

        # Grayscale — eliminates color noise
        img = img.convert('L')

        # Median filter FIRST — suppress metal-texture and sensor noise
        # without blurring actual text edges (kernel=3 is safe)
        img = img.filter(ImageFilter.MedianFilter(size=3))

        # Contrast boost — widens gap between text and background
        img = ImageEnhance.Contrast(img).enhance(2.0)

        # Sharpness AFTER noise reduction — crisp text edges only
        img = ImageEnhance.Sharpness(img).enhance(2.0)

        # Unsharp mask — recover fine detail lost in photo blur/glare
        img = img.filter(ImageFilter.UnsharpMask(radius=1, percent=120, threshold=4))

        img = img.convert('RGB')
        buf = BytesIO()
        img.save(buf, format='JPEG', quality=95, optimize=True)
        result = base64.b64encode(buf.getvalue()).decode('utf-8')
        return json.dumps({'success': True, 'data': result})
    except Exception as e:
        return json.dumps({'success': False, 'error': str(e)})
