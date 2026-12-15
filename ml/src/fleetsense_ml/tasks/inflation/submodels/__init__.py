from .damped import damped
from .flat import flat
from .ridge import ridge
from .trend import trend

MODELS = {"flat": flat, "trend": trend, "damped": damped, "ridge": ridge}
