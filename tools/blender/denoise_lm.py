import numpy as np
from pyoidn import denoise
import inspect
_sig = inspect.signature(denoise) if callable(denoise) else None
def run(g):
    f = denoise if callable(denoise) else denoise.denoise
    a = np.repeat(g[..., None], 3, 2).astype(np.float32).copy(order='C')
    try: r = f(a, filter_type='RTLightmap')
    except TypeError: r = f(a, lightmap=True)
    return np.asarray(r)[..., 0]
