import base64
import json
from io import BytesIO
from PIL import Image, ImageChops, ImageFilter, ImageOps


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

        # Illumination/glare correction — glossy embossed metal dataplates
        # rarely have even lighting; a bright glare hotspot or a shadowed
        # corner defeats any single global contrast/threshold value. Estimate
        # the local background by heavily blurring the image, then subtract
        # it from the original with a white offset. Where a pixel matches its
        # local background (bare metal, whatever the local glare/shadow
        # level) this converges to a uniform white regardless of how bright
        # or dark that background originally was; where a pixel is darker
        # than its local background (actual text) it stays darker — so the
        # lighting gradient is flattened while text-vs-background contrast
        # is preserved and made uniform across the whole plate.
        radius = max(15, min(img.size) // 40)
        background = img.filter(ImageFilter.GaussianBlur(radius=radius))
        img = ImageChops.subtract(img, background, scale=1.0, offset=255)

        # Stretch the now-flattened dynamic range, clipping outlier pixels
        # instead of a blind linear contrast multiply on top of glare.
        img = ImageOps.autocontrast(img, cutoff=1)

        # Median filter — clean up speckle noise introduced by the division
        # step and the metal's texture, without blurring text edges (kernel=3 is safe)
        img = img.filter(ImageFilter.MedianFilter(size=3))

        # Single sharpen pass — recover crisp edges without stacking two
        # full-strength sharpen operations, which can ring/halo on noisy
        # metal texture and create false strokes that confuse recognition.
        img = img.filter(ImageFilter.UnsharpMask(radius=1.5, percent=150, threshold=3))

        img = img.convert('RGB')
        buf = BytesIO()
        img.save(buf, format='JPEG', quality=95, optimize=True)
        result = base64.b64encode(buf.getvalue()).decode('utf-8')
        return json.dumps({'success': True, 'data': result})
    except Exception as e:
        return json.dumps({'success': False, 'error': str(e)})
